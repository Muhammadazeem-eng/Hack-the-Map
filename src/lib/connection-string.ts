/**
 * A database address as someone may have pasted it into a hosting dashboard:
 * with spaces around it, wrapped in quotes, or with the variable name in front.
 * Returns the bare address, or throws a message that says what is wrong
 * without repeating the value, which holds a password.
 */
export function cleanConnectionString(value: string | undefined, name = "DATABASE_URL"): string {
  let text = (value ?? "").trim();
  if (text.startsWith(`${name}=`)) text = text.slice(name.length + 1).trim();
  text = text.replace(/^(["'])(.*)\1$/, "$2").trim();
  if (!text) throw new Error(`${name} is not set.`);
  if (!/^postgres(ql)?:\/\/[^\s]+$/.test(text)) {
    throw new Error(`${name} must be a full address starting with postgresql:// and without spaces or quotes.`);
  }
  return text;
}
