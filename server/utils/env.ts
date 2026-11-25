import z from "zod";

export const env = z
  .object({
    DATABASE_FILE: z.string().default(".data/weroad.db"),
    TODAY: z.iso.date().default("2026-10-16"),
  })
  .parse(process.env);
