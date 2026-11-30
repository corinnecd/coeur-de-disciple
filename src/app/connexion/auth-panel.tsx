"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { CheckCircle2, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { authClient } from "@/lib/auth/client";

type Mode = "sign-in" | "sign-up" | "verify" | "resend-verification" | "forgot-password" | "reset-sent";

export function AuthPanel() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const normalizedEmail = email.trim().toLowerCase();

    try {
      if (mode === "resend-verification") {
        await sendVerificationCode(normalizedEmail);
        setEmail(normalizedEmail);
        setMode("verify");
        setNotice("Un nouveau code d’activation vient d’être envoyé.");
        return;
      }

      if (mode === "forgot-password") {
        const result = await authClient.requestPasswordReset({
          email: normalizedEmail,
          redirectTo: `${window.location.origin}/connexion/reinitialiser`,
        });
        if (result.error) throw new Error(result.error.message);
        setEmail(normalizedEmail);
        setMode("reset-sent");
        return;
      }

      if (mode === "verify") {
        const form = new FormData(event.currentTarget);
        const otp = String(form.get("otp") ?? "").trim();
        const verified = await authClient.emailOtp.verifyEmail({ email: normalizedEmail, otp });
        if (verified.error) throw new Error(verified.error.message);
        const signedIn = await authClient.signIn.email({ email: normalizedEmail, password });
        if (signedIn.error) throw new Error(signedIn.error.message);
        router.push("/onboarding"); router.refresh(); return;
      }
      if (mode === "sign-up") {
        const cleanFirstName = firstName.trim();
        const cleanLastName = lastName.trim();
        if (!cleanFirstName || !cleanLastName) throw new Error("Renseignez votre prénom et votre nom séparément.");
        const result = await authClient.signUp.email({ name: cleanFirstName + " " + cleanLastName, email: normalizedEmail, password });
        if (result.error) throw new Error(result.error.message);
        await sendVerificationCode(normalizedEmail);
        localStorage.setItem("coeur-de-disciple.pending-name", JSON.stringify({ firstName: cleanFirstName, lastName: cleanLastName, email: normalizedEmail }));
        setEmail(normalizedEmail);
        setMode("verify"); return;
      }
      const result = await authClient.signIn.email({ email: normalizedEmail, password });
      if (result.error) throw new Error(result.error.message);
      router.push("/aujourdhui"); router.refresh();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "";
      setError(translateAuthError(message, mode));
    }
    finally { setBusy(false); }
  }

  async function signInWithGoogle() {
    setBusy(true); setError(""); setNotice("");
    const result = await authClient.signIn.social({ provider: "google", callbackURL: "/onboarding" });
    if (result?.error) { setError(result.error.message ?? "Connexion Google impossible."); setBusy(false); }
  }

  async function resendVerificationCode() {
    setBusy(true); setError(""); setNotice("");
    try {
      await sendVerificationCode(email.trim().toLowerCase());
      setNotice("Un nouveau code d’activation vient d’être envoyé. Vérifiez aussi le dossier Indésirables.");
    } catch (caught) {
      setError(translateAuthError(caught instanceof Error ? caught.message : "", "resend-verification"));
    } finally {
      setBusy(false);
    }
  }

  function switchMode(next: Mode) { setMode(next); setError(""); setNotice(""); }

  if (mode === "verify") return <div className="auth-card"><CheckCircle2 className="auth-success-icon" size={34}/><h1 className="auth-title mt-5">Vérifiez votre adresse</h1><p className="auth-copy">Un code a été envoyé à <strong>{email}</strong>. Saisissez-le pour activer votre compte.</p><form onSubmit={submit} className="mt-7 space-y-4"><label className="auth-label">Code de vérification<input className="auth-input mt-2 text-center text-xl tracking-[.35em]" name="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={8} required/></label>{notice && <p className="auth-notice" role="status">{notice}</p>}{error && <p className="auth-error" role="alert">{error}</p>}<SubmitButton busy={busy} label="Vérifier mon compte" /></form><button type="button" onClick={resendVerificationCode} disabled={busy} className="auth-back-button">Renvoyer le code d’activation</button><button type="button" onClick={() => switchMode("resend-verification")} className="auth-back-button mt-2">Utiliser une autre adresse e-mail</button></div>;

  if (mode === "reset-sent") return <div className="auth-card"><CheckCircle2 className="auth-success-icon" size={34}/><p className="eyebrow mt-5">Lien envoyé</p><h1 className="auth-title">Consultez votre boîte e-mail.</h1><p className="auth-copy">Si un compte existe pour <strong>{email}</strong>, vous recevrez un lien permettant de définir un nouveau mot de passe. Le lien reste volontairement neutre pour protéger les comptes.</p><button type="button" onClick={() => switchMode("sign-in")} className="auth-primary mt-7">Revenir à la connexion</button></div>;

  if (mode === "forgot-password") return <div className="auth-card"><p className="eyebrow">Accès au compte</p><h1 className="auth-title">Définir un nouveau mot de passe.</h1><p className="auth-copy">Saisissez l’adresse Gmail utilisée avec Google. Vous recevrez un lien sécurisé pour créer un mot de passe utilisable en plus de la connexion Google.</p><form onSubmit={submit} className="mt-7 space-y-4"><label className="auth-label">Adresse e-mail<input className="auth-input mt-2" type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" required/></label>{error && <p className="auth-error" role="alert">{error}</p>}<SubmitButton busy={busy} label="Recevoir le lien sécurisé"/></form><button type="button" onClick={() => switchMode("sign-in")} className="auth-back-button">Revenir à la connexion</button></div>;

  if (mode === "resend-verification") return <div className="auth-card"><p className="eyebrow">Activation du compte</p><h1 className="auth-title">Recevoir un nouveau code.</h1><p className="auth-copy">Indiquez l’adresse utilisée lors de la création du compte. Nous vous enverrons un nouveau code d’activation.</p><form onSubmit={submit} className="mt-7 space-y-4"><label className="auth-label">Adresse e-mail<input className="auth-input mt-2" type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" required/></label>{error && <p className="auth-error" role="alert">{error}</p>}<SubmitButton busy={busy} label="Envoyer le code d’activation"/></form><button type="button" onClick={() => switchMode("sign-in")} className="auth-back-button">Revenir à la connexion</button></div>;

  return <div className="auth-card"><p className="eyebrow">Votre espace personnel</p><h1 className="auth-title">{mode === "sign-in" ? "Heureux de vous retrouver." : "Faisons le premier pas."}</h1><p className="auth-copy">{mode === "sign-in" ? "Connectez-vous pour reprendre votre parcours." : "Créez votre compte et rejoignez votre groupe de disciples."}</p><div className="auth-tabs"><button type="button" onClick={() => switchMode("sign-in")} className={`auth-tab ${mode === "sign-in" ? "auth-tab-active" : ""}`}>Connexion</button><button type="button" onClick={() => switchMode("sign-up")} className={`auth-tab ${mode === "sign-up" ? "auth-tab-active" : ""}`}>Créer un compte</button></div><button type="button" onClick={signInWithGoogle} disabled={busy} className="auth-google"><span>G</span>Continuer avec Google</button><div className="auth-divider"><span/>ou par e-mail<span/></div><form onSubmit={submit} className="space-y-4">{mode === "sign-up" && <div className="grid gap-4 sm:grid-cols-2"><label className="auth-label">Prénom<input className="auth-input mt-2" value={firstName} onChange={event => setFirstName(event.target.value)} autoComplete="given-name" required/></label><label className="auth-label">Nom<input className="auth-input mt-2" value={lastName} onChange={event => setLastName(event.target.value)} autoComplete="family-name" required/></label></div>}<label className="auth-label">Adresse e-mail<input className="auth-input mt-2" type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" required/></label><label className="auth-label">Mot de passe<div className="auth-password-field"><input className="auth-input" type={showPassword ? "text" : "password"} value={password} onChange={event => setPassword(event.target.value)} autoComplete={mode === "sign-up" ? "new-password" : "current-password"} minLength={8} required/><button type="button" className="auth-password-toggle" onClick={() => setShowPassword(current => !current)} aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} aria-pressed={showPassword}>{showPassword ? <EyeOff size={20}/> : <Eye size={20}/>}</button></div></label>{mode === "sign-in" && <><button type="button" className="auth-forgot-button" onClick={() => switchMode("forgot-password")}>Mot de passe oublié ou compte créé avec Google ?</button><button type="button" className="auth-activation-button" onClick={() => switchMode("resend-verification")}>Vous n’avez pas reçu le code d’activation ?</button></>}{error && <p className="auth-error" role="alert">{error}</p>}<SubmitButton busy={busy} label={mode === "sign-in" ? "Se connecter" : "Créer mon compte"}/></form><p className="auth-terms">En continuant, vous acceptez la charte communautaire et la politique de confidentialité.</p></div>;
}

function SubmitButton({ busy, label }:{ busy:boolean; label:string }) { return <button disabled={busy} className="auth-primary">{busy && <LoaderCircle className="animate-spin" size={18}/>} {label}</button>; }

function translateAuthError(message: string, mode: Mode) {
  const normalizedMessage = message.toLowerCase();

  if (normalizedMessage.includes("invalid email or password") || normalizedMessage.includes("invalid credentials")) {
    return "Adresse e-mail ou mot de passe incorrect. Si votre compte a été créé avec Google, utilisez « Continuer avec Google ».";
  }

  if (normalizedMessage.includes("email not verified")) {
    return "Votre adresse e-mail n’est pas encore vérifiée. Consultez votre boîte de réception.";
  }

  if (normalizedMessage.includes("user already exists") || normalizedMessage.includes("already registered")) {
    return "Un compte existe déjà avec cette adresse. Connectez-vous ou utilisez Google.";
  }

  if (normalizedMessage.includes("password") && normalizedMessage.includes("8")) {
    return "Le mot de passe doit contenir au moins 8 caractères.";
  }

  if (normalizedMessage.includes("too many") || normalizedMessage.includes("rate limit")) {
    return "Trop de tentatives ont été effectuées. Patientez quelques minutes avant de réessayer.";
  }

  if (normalizedMessage.includes("reset password isn't enabled") || normalizedMessage.includes("reset_password_disabled")) {
    return "La réinitialisation du mot de passe n’est pas encore activée. Utilisez « Continuer avec Google ».";
  }

  if (normalizedMessage.includes("send email verification is not implemented")) {
    return "L’envoi des e-mails d’activation n’est pas encore configuré dans Neon Auth.";
  }

  return mode === "sign-in"
    ? "Connexion impossible pour le moment. Vérifiez vos informations ou continuez avec Google."
    : "Création du compte impossible pour le moment. Vérifiez les informations saisies et réessayez.";
}

async function sendVerificationCode(email: string) {
  const result = await authClient.emailOtp.sendVerificationOtp({
    email,
    type: "email-verification",
  });
  if (result.error) throw new Error(result.error.message);
}
