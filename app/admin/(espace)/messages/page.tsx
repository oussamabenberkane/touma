import type { Metadata } from "next";
import styles from "@/components/admin/admin.module.css";
import { Messages } from "@/components/admin/messages";
import { getMessages } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Messages des clubs" };

/** Waits for the session: nothing private can be shown in advance. */
export const instant = false;

export default async function Page() {
  const { messages, more } = await getMessages();
  return (
    <>
      <h1>Messages des clubs</h1>
      <p className={styles.intro}>Si tu réponds, le club verra ton adresse e-mail. N’envoie jamais d’argent ni de copie de passeport sans en parler à un proche.</p>
      <Messages messages={messages} more={more} />
    </>
  );
}
