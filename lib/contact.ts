export type ContactField = "name" | "club" | "email" | "message";

export type ContactState =
  | { status: "idle" | "sent" }
  | { status: "invalid"; invalid: ContactField[]; values: Record<ContactField, string> }
  | { status: "limited" | "error"; values: Record<ContactField, string> };
