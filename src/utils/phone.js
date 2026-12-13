// "622123456" -> "+224 622 12 34 56". Anything else is returned as given.
export const formatPhone = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length === 9 ? `+224 ${digits.replace(/(\d{3})(\d{2})(\d{2})(\d{2})/, "$1 $2 $3 $4")}` : String(phone || "");
};
