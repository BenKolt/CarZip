import {
  motion,
  useIsPresent,
  useReducedMotion,
  type HTMLMotionProps,
} from "framer-motion";

// Keep the exiting form visible just long enough to settle, but never submit it twice.
export function Panel({
  sheet,
  ...props
}: HTMLMotionProps<"article"> & { sheet?: boolean }) {
  const present = useIsPresent();
  const reduced = useReducedMotion();
  return (
    <motion.article
      {...props}
      inert={!present}
      initial={
        reduced
          ? false
          : { opacity: 0, y: sheet ? 38 : 16, scale: sheet ? 1 : 0.975 }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.235, ease: [0.18, 0.86, 0.26, 1] }}
      exit={{
        opacity: 0,
        y: reduced ? 0 : sheet ? 24 : 9,
        scale: reduced || sheet ? 1 : 0.985,
        transition: {
          duration: reduced ? 0 : 0.135,
          ease: [0.38, 0, 0.8, 0.42],
        },
      }}
    />
  );
}
