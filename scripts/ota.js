#!/usr/bin/env node
// Over-the-air updates, with guards.
//
//   yarn ota:record [--profile production]
//     At each store build: saves the native fingerprint of this version.
//   yarn eas-update --message "..." [--critical] [--rollout 10] [--profile staging] [--dry-run]
//     Publishes the JS update to the profile's channel.
//
// Publishing is refused when native code differs from what the store build of this
// version shipped (a new store build and a version bump are needed), when the work
// tree has uncommitted or unpushed changes, or when not on a release branch.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const FINGERPRINTS = path.join(ROOT, "ota/native-fingerprints.json");
const CRITICAL = path.join(ROOT, "ota/critical.json");
const RELEASE_BRANCHES = ["develop", "main"];
const PLATFORMS = ["android", "ios"];

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const writeJson = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n");

const parseArgs = (argv) => {
  const args = { profile: "production", critical: false, dryRun: false, message: null, rollout: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--critical") args.critical = true;
    else if (arg === "--dry-run") args.dryRun = true;
    else if (arg === "--message") args.message = argv[++i];
    else if (arg === "--profile") args.profile = argv[++i];
    else if (arg === "--rollout") args.rollout = Number(argv[++i]);
    else throw new Error(`Unknown option ${arg}`);
  }
  return args;
};

// The profile's own env from eas.json: never the local .env, which points at a
// development backend.
const profileEnv = (eas, profile) => {
  const build = eas.build?.[profile];
  if (!build?.channel) throw new Error(`eas.json has no build profile "${profile}" with a channel.`);
  const env = { ...(build.env || {}) };
  if (!env.EXPO_PUBLIC_ENV_NAME || !env.EXPO_PUBLIC_PROVIDER_URL) {
    throw new Error(`eas.json profile "${profile}" must set EXPO_PUBLIC_ENV_NAME and EXPO_PUBLIC_PROVIDER_URL.`);
  }
  return { channel: build.channel, env };
};

// Every reason not to publish; empty when it is safe.
const publishProblems = ({ args, branch, dirty, pushed, version, recorded, current }) => {
  const problems = [];
  if (!args.message || !args.message.trim()) problems.push('Add --message "what this update changes".');
  if (args.rollout !== null && !(Number.isInteger(args.rollout) && args.rollout >= 1 && args.rollout <= 100)) {
    problems.push("--rollout takes a whole percentage from 1 to 100.");
  }
  if (args.critical && args.rollout !== null) problems.push("A critical update goes to everyone: drop --rollout.");
  if (!RELEASE_BRANCHES.includes(branch)) problems.push(`Publish from ${RELEASE_BRANCHES.join(" or ")}, not "${branch}".`);
  if (dirty) problems.push("The work tree has uncommitted changes: they would ship in the update. Commit or stash them.");
  if (!pushed) problems.push("This commit is not pushed: push it first, so what ships can be found again.");
  if (!recorded) {
    problems.push(`No native fingerprint recorded for ${version} (${args.profile}). Run "yarn ota:record --profile ${args.profile}" when building ${version} for the store.`);
  } else {
    PLATFORMS.forEach((platform) => {
      if (recorded[platform] !== current[platform]) {
        problems.push(
          `Native code changed on ${platform} since the ${version} store build. An update would crash phones on ${version}: bump "version" in app.json and make a store build instead.`
        );
      }
    });
  }
  return problems;
};

// Recording twice is fine when nothing native changed; otherwise the version must move.
const recordProblem = ({ version, recorded, current }) =>
  recorded && PLATFORMS.some((platform) => recorded[platform] !== current[platform])
    ? `${version} was already recorded with different native code. Bump "version" in app.json for this store build.`
    : null;

// No --environment: the profile's env from eas.json is passed explicitly instead.
// --clear-cache so no bundle built with another backend URL is reused.
const easUpdateArgs = ({ channel, message, rollout }) => [
  "update",
  "--channel",
  channel,
  "--message",
  message,
  "--clear-cache",
  "--non-interactive",
  ...(rollout !== null && rollout < 100 ? ["--rollout-percentage", String(rollout)] : []),
];

const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();

const nativeFingerprints = async (env) => {
  const { createFingerprintAsync } = require("@expo/fingerprint");
  Object.assign(process.env, env);
  const result = {};
  for (const platform of PLATFORMS) {
    result[platform] = (await createFingerprintAsync(ROOT, { platforms: [platform], silent: true })).hash;
  }
  return result;
};

const appVersion = () => readJson(path.join(ROOT, "app.json")).expo.version;

const record = async (args) => {
  const { env } = profileEnv(readJson(path.join(ROOT, "eas.json")), args.profile);
  const version = appVersion();
  const all = readJson(FINGERPRINTS);
  const current = await nativeFingerprints(env);
  const problem = recordProblem({ version, recorded: all[args.profile]?.[version], current });
  if (problem) throw new Error(problem);
  all[args.profile] = { ...all[args.profile], [version]: current };
  writeJson(FINGERPRINTS, all);
  console.log(`Recorded the native fingerprint of ${version} (${args.profile}). Commit ota/native-fingerprints.json with this store build.`);
};

const publish = async (args) => {
  const { channel, env } = profileEnv(readJson(path.join(ROOT, "eas.json")), args.profile);
  const version = appVersion();
  const branch = git("rev-parse", "--abbrev-ref", "HEAD");
  const dirty = git("status", "--porcelain") !== "";
  const pushed = git("branch", "-r", "--contains", "HEAD") !== "";
  const recorded = readJson(FINGERPRINTS)[args.profile]?.[version];
  const current = await nativeFingerprints(env);
  const problems = publishProblems({ args, branch, dirty, pushed, version, recorded, current });
  if (problems.length) throw new Error(["Not published:", ...problems.map((p) => `  - ${p}`)].join("\n"));

  if (args.critical) {
    const next = readJson(CRITICAL).criticalIndex + 1;
    if (!args.dryRun) {
      writeJson(CRITICAL, { criticalIndex: next });
      git("commit", "-m", `OTA critical update ${next}: ${args.message}`, "--", "ota/critical.json");
    }
    console.log(`Critical update ${next}: phones install it at launch, or on return to the app when no ride is in progress.`);
  }

  const easArgs = easUpdateArgs({ channel, message: args.message, rollout: args.rollout });
  console.log(`Publishing ${version} to the "${channel}" channel.`);
  if (args.dryRun) {
    console.log(`Dry run: all checks passed. Would run: eas ${easArgs.join(" ")}`);
    return;
  }
  execFileSync("eas", easArgs, { cwd: ROOT, stdio: "inherit", env: { ...process.env, ...env } });

  if (process.env.SENTRY_AUTH_TOKEN) {
    execFileSync("npx", ["sentry-expo-upload-sourcemaps", "dist"], { cwd: ROOT, stdio: "inherit", env: { ...process.env, ...env } });
  } else {
    console.warn("SENTRY_AUTH_TOKEN is not set: source maps were not uploaded, so crash reports from this update will be hard to read.");
  }
  if (args.critical) console.log("Push the critical-index commit: git push");
};

const main = async () => {
  const [command, ...rest] = process.argv.slice(2);
  const args = parseArgs(rest);
  if (command === "record") return record(args);
  if (command === "publish") return publish(args);
  throw new Error('Use "record" or "publish".');
};

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

module.exports = { parseArgs, profileEnv, publishProblems, recordProblem, easUpdateArgs };
