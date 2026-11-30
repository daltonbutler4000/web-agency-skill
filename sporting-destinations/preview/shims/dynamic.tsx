import { lazy, Suspense, type ComponentType, type ReactNode } from "react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function dynamic<P extends object>(loader: () => Promise<{ default: ComponentType<P> } | ComponentType<P>>, opts?: { ssr?: boolean; loading?: () => ReactNode }) {
  const Lazy = lazy(async () => {
    const m = await loader();
    return "default" in m ? m : { default: m };
  });
  return function Dynamic(props: P) {
    return (
      <Suspense fallback={opts?.loading?.() ?? null}>
        <Lazy {...props} />
      </Suspense>
    );
  };
}
