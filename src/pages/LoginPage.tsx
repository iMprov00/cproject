import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { ThemeToggle } from "../components/ThemeToggle";
import { useDashboard } from "../state/DashboardContext";

export const LoginPage = () => {
  const { login, state, toggleTheme } = useDashboard();
  const [loginName, setLoginName] = useState("");
  const [password, setPassword] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!login(loginName, password)) {
      toast.error("Неверный логин или пароль");
      return;
    }
    toast.success("Вы вошли");
  };

  return (
    <div className="grid min-h-dvh place-items-center bg-[var(--bg)] px-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle theme={state.theme} onToggle={toggleTheme} />
      </div>
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--card-shadow)]"
      >
        <div className="flex items-center gap-3">
          <img
            src="/favicon.svg"
            alt=""
            className="size-11 rounded-2xl"
          />
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
              Совместный прогресс
            </p>
            <p className="text-lg font-semibold text-[var(--text)]">CProject</p>
          </div>
        </div>
        <h1 className="mt-5 text-3xl font-semibold text-[var(--text)]">Вход</h1>
        <label className="mt-6 block text-sm text-[var(--text)]">
          Имя
          <input
            value={loginName}
            onChange={(event) => setLoginName(event.target.value)}
            autoComplete="username"
            className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"
            placeholder="Максим"
          />
        </label>
        <label className="mt-4 block text-sm text-[var(--text)]">
          Пароль
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"
            placeholder="••••••"
          />
        </label>
        <button
          type="submit"
          className="mt-5 min-h-11 w-full rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-[#06231d]"
        >
          Войти
        </button>
      </form>
    </div>
  );
};
