import { signOutAction } from "../../actions/auth";
import { Button } from "../atoms/button";

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <Button type="submit" variant="outline">
        Keluar
      </Button>
    </form>
  );
}
