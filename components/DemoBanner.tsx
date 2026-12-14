import { DEMO_MODE, DEMO_TEST_CARD } from "@/lib/demo/mode";

/** Thin strip above the navbar on the public demo. Renders nothing unless demo mode is on. */
export default function DemoBanner() {
  if (!DEMO_MODE) return null;
  return (
    <div role="note" className="bg-[#386631] px-4 py-2 text-center text-xs text-white sm:text-sm">
      <span className="font-semibold">Demo:</span> no real money is charged. At checkout pay with card{" "}
      <span className="font-mono font-semibold whitespace-nowrap">{DEMO_TEST_CARD}</span>, any future date and any
      CVC.
    </div>
  );
}
