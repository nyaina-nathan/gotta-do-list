'use client';

type Props = {
  onLogout: () => void;
};

export default function TaskHeader({ onLogout }: Props) {
  return (
    <header className="bg-primary text-white px-6 py-4 flex items-center justify-between">
      <h1 className="font-display text-3xl tracking-wide">GOTTA-DO LIST</h1>
      <button
        type="button"
        onClick={onLogout}
        className="text-sm font-bold text-white/80 hover:text-white transition-colors focus-visible:outline-none focus-visible:underline"
      >
        LOG OUT
      </button>
    </header>
  );
}
