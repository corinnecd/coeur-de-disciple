"use client";

import Link from "next/link";
import { CheckCircle2, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { FormEvent, useState } from "react";
import { authClient } from "@/lib/auth/client";

export function ResetPasswordPanel({ token, invalidToken }: { token?: string; invalidToken?: boolean }) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!token || invalidToken) {
      setError("Ce lien est invalide ou a expiré. Demandez un nouveau lien depuis la page de connexion.");
      return;
    }
    if (password !== confirmation) {
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setBusy(true);
    const result = await authClient.resetPassword({ newPassword: password, token });
    if (result.error) {
      setError("Ce lien est invalide ou a expiré. Demandez un nouveau lien depuis la page de connexion.");
      setBusy(false);
      return;
    }
    setSuccess(true);
    setBusy(false);
  }

  if (success) {
    return <div className="auth-card"><CheckCircle2 className="auth-success-icon" size={34}/><p className="eyebrow mt-5">Mot de passe enregistré</p><h1 className="auth-title">Votre accès est prêt.</h1><p className="auth-copy">Vous pouvez maintenant vous connecter avec votre adresse e-mail et ce nouveau mot de passe. La connexion Google reste également disponible.</p><Link href="/connexion" className="auth-primary mt-7">Se connecter</Link></div>;
  }

  return <div className="auth-card"><p className="eyebrow">Accès sécurisé</p><h1 className="auth-title">Choisissez votre mot de passe.</h1><p className="auth-copy">Il doit contenir au moins 8 caractères.</p><form onSubmit={submit} className="mt-7 space-y-4"><label className="auth-label">Nouveau mot de passe<div className="auth-password-field"><input className="auth-input" type={showPassword ? "text" : "password"} value={password} onChange={event => setPassword(event.target.value)} autoComplete="new-password" minLength={8} required/><button type="button" className="auth-password-toggle" onClick={() => setShowPassword(current => !current)} aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} aria-pressed={showPassword}>{showPassword ? <EyeOff size={20}/> : <Eye size={20}/>}</button></div></label><label className="auth-label">Confirmer le mot de passe<input className="auth-input mt-2" type={showPassword ? "text" : "password"} value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="new-password" minLength={8} required/></label>{error && <p className="auth-error" role="alert">{error}</p>}<button disabled={busy} className="auth-primary">{busy && <LoaderCircle className="animate-spin" size={18}/>}Enregistrer le mot de passe</button></form><Link href="/connexion" className="auth-back-button block text-center">Revenir à la connexion</Link></div>;
}
