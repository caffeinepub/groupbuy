import { Navigate } from "@tanstack/react-router";
import { ShoppingBasket } from "lucide-react";
import { Button } from "../components/ui/button";
import { useAuthContext } from "../context/AuthContext";

export function SignInPage() {
  const { isAuthenticated, login } = useAuthContext();

  if (isAuthenticated) return <Navigate to="/" />;

  return (
    <div
      className="flex items-center justify-center min-h-screen bg-background p-6"
      data-ocid="signin-page"
    >
      <div className="w-full max-w-sm">
        {/* Card */}
        <div className="bg-card border border-border rounded-2xl shadow-elevated p-10 text-center">
          {/* Logo */}
          <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-primary text-primary-foreground mx-auto mb-6 shadow-subtle">
            <ShoppingBasket size={28} />
          </div>

          <h1 className="text-3xl font-display font-bold text-foreground mb-2 tracking-tight">
            GroupBuy
          </h1>
          <p className="text-muted-foreground text-sm mb-8 leading-relaxed max-w-xs mx-auto">
            Community-powered group buying. Pool orders with neighbours to meet
            supplier minimums and share shipping costs.
          </p>

          <Button
            onClick={login}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 transition-smooth py-6 text-base font-semibold rounded-xl"
            data-ocid="signin-ii-button"
          >
            Sign in with Internet Identity
          </Button>

          <p className="text-xs text-muted-foreground mt-6">
            Secure, passwordless login powered by the Internet Computer.
          </p>
        </div>

        {/* Footer */}
        <p className="text-xs text-muted-foreground text-center mt-6">
          © {new Date().getFullYear()}.{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
          >
            Built with love using caffeine.ai
          </a>
        </p>
      </div>
    </div>
  );
}
