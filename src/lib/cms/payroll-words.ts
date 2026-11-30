const SMALL = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function belowThousand(value: number): string {
  const parts: string[] = [];
  if (value >= 100) {
    parts.push(`${SMALL[Math.floor(value / 100)]} hundred`);
    value %= 100;
  }
  if (value >= 20) {
    parts.push(TENS[Math.floor(value / 10)] + (value % 10 ? `-${SMALL[value % 10]}` : ""));
  } else if (value > 0) parts.push(SMALL[value]);
  return parts.join(" ");
}

function indianNumber(value: number): string {
  if (value === 0) return "zero";
  const chunks: [number, string][] = [[10_000_000, "crore"], [100_000, "lakh"], [1_000, "thousand"], [1, ""]];
  const parts: string[] = [];
  let remaining = value;
  for (const [size, label] of chunks) {
    const count = Math.floor(remaining / size);
    if (count) {
      parts.push(`${belowThousand(count)}${label ? ` ${label}` : ""}`);
      remaining %= size;
    }
  }
  return parts.join(" ");
}

export function amountInWords(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0 || Math.round(amount * 100) !== amount * 100) throw new Error("Amount must be a non-negative rupee value with up to two decimals.");
  const totalPaise = Math.round(amount * 100);
  const rupees = Math.floor(totalPaise / 100);
  const coins = totalPaise % 100;
  const title = (text: string) => text.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  const words = `Rupees ${title(indianNumber(rupees))}`;
  return coins ? `${words} and ${title(indianNumber(coins))} Paise Only` : `${words} Only`;
}
