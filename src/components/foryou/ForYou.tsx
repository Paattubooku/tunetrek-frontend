import { SparklesIcon } from "lucide-react";
import { motion } from "motion/react";
import { HRow } from "@/components/media/HRow";
import { Shelf } from "@/components/media/Shelf";
import { Skeleton } from "@/components/ui/skeleton";
import { forYouQuery, useSignedInQuery } from "@/lib/api/queries";
import { MixCard } from "./MixCard";
import { RevealText } from "@/components/motion/RevealText";

const slide = "w-[42%] shrink-0 snap-start sm:w-[30%] md:w-[23%] lg:w-[18.5%] xl:w-[15.5%] 2xl:w-[13%]";

/** Signed-in Home: Made for you (Daily Mixes, Discover Weekly, On Repeat), Because you listened to, top artists. */
export function ForYou() {
  const q = useSignedInQuery(forYouQuery);
  if (q.isError) return null;
  if (q.isLoading)
    return (
      <section>
        <RevealText text="Made for you" className="mb-3 font-display text-xl font-bold tracking-tight sm:text-2xl" />
        <div className="flex gap-3 overflow-hidden sm:gap-4">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className={slide}>
              <Skeleton className="aspect-square w-full rounded-xl" />
              <Skeleton className="mt-2.5 h-3.5 w-4/5" />
            </div>
          ))}
        </div>
      </section>
    );
  const d = q.data;
  if (!d) return null;
  return (
    <>
      {d.coldStart ? (
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4 rounded-3xl border bg-linear-to-br from-primary/15 to-brand-2/10 p-5 sm:p-6">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/20 text-primary">
            <SparklesIcon className="size-6" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold">Your mixes are on the way</h2>
            <p className="text-sm text-muted-foreground">Play and like a few songs. TuneTrek learns your taste and builds Daily Mixes and Discover Weekly for you.</p>
          </div>
        </motion.section>
      ) : (
        !!d.mixes.length && (
          <motion.section initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.5, ease: "easeOut" }}>
            <RevealText text="Made for you" className="font-display text-xl font-bold tracking-tight sm:text-2xl" />
            <p className="mb-3 text-sm text-muted-foreground">Mixes from what you play, updated daily</p>
            <HRow label="Made for you">
              {d.mixes.map((m) => (
                <div key={m.id} className={slide}>
                  <MixCard mix={m} />
                </div>
              ))}
            </HRow>
          </motion.section>
        )
      )}
      {d.sections.map((s) => (
        <Shelf key={s.key} title={s.title} items={s.items} />
      ))}
    </>
  );
}
