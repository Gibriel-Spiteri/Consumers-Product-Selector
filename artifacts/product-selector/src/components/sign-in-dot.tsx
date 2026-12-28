import { useEffect, useRef, useState } from "react";
import { authHeaders, useAuth } from "@/context/auth-context";

const RECHECK_MS = 3 * 60 * 1000;
const GREEN = "#16A34A";
const RED = "#DC2626";
const GREY = "#71717A";

interface SignInDotProps {
  /** What the app already knows. null: it cannot tell right now, for example offline. */
  signedIn: boolean | null;
  /** The words while signed in. Say "with NetSuite" only where every sign-in goes through NetSuite. */
  label?: string;
  /** The colour behind the logo. */
  ring?: string;
  size?: number;
  /**
   * Only for an app that does not notice by itself that a sign-in ended. It must only read:
   * never renew the sign-in, sign anyone out or call NetSuite. Return null when there is no clear answer.
   */
  check?: () => Promise<boolean | null>;
}

/** Sits on the top right corner of the app logo. Its parent needs position: relative. */
export function SignInDot({ signedIn, label = "Signed in", ring = "#FFFFFF", size = 10, check }: SignInDotProps) {
  const [ended, setEnded] = useState(false);
  const checkRef = useRef(check);
  checkRef.current = check;
  const watching = Boolean(check) && signedIn === true;

  useEffect(() => {
    setEnded(false);
    if (!watching) return;
    let live = true;
    const run = async () => {
      if (document.visibilityState === "hidden") return;
      // No answer says nothing about the sign-in: keep the last one.
      const answer = await checkRef.current?.().catch(() => null);
      if (live && typeof answer === "boolean") setEnded(!answer);
    };
    const onReturn = () => void run();
    const timer = window.setInterval(onReturn, RECHECK_MS);
    window.addEventListener("focus", onReturn);
    return () => {
      live = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", onReturn);
    };
  }, [watching]);

  const status = signedIn === true && ended ? false : signedIn;
  const text =
    status === null
      ? "Offline. Your sign-in cannot be checked."
      : status
        ? label
        : "Not signed in. Reload this page to sign in.";

  return (
    <span
      role="img"
      aria-label={text}
      title={text}
      data-testid="sign-in-dot"
      data-signed-in={String(status)}
      style={{
        position: "absolute",
        top: -4,
        right: -4,
        width: size,
        height: size,
        borderRadius: "50%",
        boxShadow: `0 0 0 2px ${ring}`,
        background: status === null ? GREY : status ? GREEN : RED,
      }}
    />
  );
}

/**
 * Reads the end date in the saved sign-in token. /api/auth/verify is not used here: it issues a new
 * token on every call and also answers "not valid" when the employee list cannot be read.
 */
async function stillSignedIn() {
  const token = authHeaders().Authorization?.slice("Bearer ".length);
  if (!token) return false;
  const payload = token.split(".")[0].replace(/-/g, "+").replace(/_/g, "/");
  const { x } = JSON.parse(atob(payload)) as { x?: number };
  return typeof x === "number" ? x > Date.now() : null;
}

export function AppSignInDot() {
  const { employee } = useAuth();
  return <SignInDot signedIn={Boolean(employee)} check={stillSignedIn} />;
}
