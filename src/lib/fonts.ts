import { Archivo, Roboto_Slab } from "next/font/google";

/** Body text. */
export const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

/** Headings and buttons. */
export const robotoSlab = Roboto_Slab({
  subsets: ["latin"],
  variable: "--font-slab",
  display: "swap",
});

/** Both font variables, for the <html> element. */
export const fontVariables = `${archivo.variable} ${robotoSlab.variable}`;
