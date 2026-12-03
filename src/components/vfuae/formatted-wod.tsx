type FormattedWodProps = {
  body: string;
};

function cleanLine(value: string) {
  return value
    .trim()
    .replace(/^["“”]+|["“”]+$/g, "")
    .replace(/^\*{1,2}/, "")
    .replace(/\*{1,2}$/, "")
    .trim();
}

function isHeading(value: string) {
  return /^(for time|amrap|emom|every minute|strength|skill|wod)\b/i.test(value) || (value.endsWith(":") && value.length < 50);
}

export function FormattedWod({ body }: FormattedWodProps) {
  const lines = body
    .split(/\n+/)
    .map(cleanLine)
    .filter(Boolean);

  return (
    <div className="space-y-2.5 rounded-2xl bg-slate-50/80 p-4 dark:bg-white/[0.025]">
      {lines.map((line, index) => {
        const key = `${index}-${line}`;

        if (/^(into|then)$/i.test(line)) {
          return (
            <div key={key} className="flex items-center gap-3 py-1">
              <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
              <span className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-600 dark:text-cyan-300">
                Then
              </span>
              <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
            </div>
          );
        }

        if (/^no reservation\b/i.test(line)) {
          return (
            <p
              key={key}
              className="mt-3 rounded-xl border border-amber-200/80 bg-amber-50 px-3 py-2 text-xs font-semibold leading-5 text-amber-800 dark:border-amber-300/15 dark:bg-amber-300/[0.06] dark:text-amber-200"
            >
              {line}
            </p>
          );
        }

        if (/^(time cap|perform as)\b/i.test(line)) {
          return (
            <p key={key} className="text-xs font-medium leading-5 text-slate-500 dark:text-slate-400">
              {line}
            </p>
          );
        }

        if (isHeading(line)) {
          return (
            <p key={key} className="pt-1 text-sm font-black uppercase tracking-[0.08em] text-slate-950 dark:text-white">
              {line.replace(/:$/, "")}
            </p>
          );
        }

        return (
          <p key={key} className="text-sm leading-6 text-slate-700 dark:text-slate-300">
            {line}
          </p>
        );
      })}
    </div>
  );
}
