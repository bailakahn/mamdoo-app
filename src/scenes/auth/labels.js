import { t, t2 } from "_utils/lang";

// Rider screens read the client text (t), ride-driver screens the partner text
// (t2, partner first). Both files have a `phoneAuth` section.
export const textFor = (app) => (app === "client" ? t : t2);

export const errorTextFor = (app) => (result) => {
  const tr = textFor(app);
  return tr(result?.code || result?.error?.code || "phoneAuth.errorGeneric");
};
