import { z } from "zod"

// Agency operators can target a managed client by org id; validated server-side
// (the operator must hold an admin-equivalent membership in that client org).
// Omit for your own data.
export const clientParam = z
  .string()
  .optional()
  .describe(
    "Agency only: target a managed client org by its id to query that client's data. Omit for your own."
  )
