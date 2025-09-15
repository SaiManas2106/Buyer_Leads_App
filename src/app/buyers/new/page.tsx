import NewForm from "@/components/NewBuyerForm";
import { getCurrentUser } from "@/lib/auth";

export default async function NewBuyerPage(){
  await getCurrentUser(true);
  return (
    <main className="stack">
      <h1>Create Lead</h1>
      <NewForm />
    </main>
  );
}
