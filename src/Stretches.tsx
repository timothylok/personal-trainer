import type { Stretch } from './data/stretches';
import { useI18n } from './i18n';

export function StretchPhoto({ frame, name }: { frame: string; name: string }) {
  const { t } = useI18n();
  return <img className="stretch-photo" src={`/moves/${frame}.jpg`} alt={t.photoLabel(name)} loading="lazy" />;
}

/** A list where each stretch opens to show its photo and instructions. */
export function StretchList({ stretches }: { stretches: Stretch[] }) {
  const { t, lang } = useI18n();
  return (
    <ul className="stretches">
      {stretches.map((s) => {
        const text = lang === 'en' ? s.en : s;
        return (
          <li key={s.id}>
            <details>
              <summary>
                <span>{text.name}</span>
                <span>{s.perSide ? t.holdEachSide : t.hold}</span>
              </summary>
              <StretchPhoto frame={s.frames[0]} name={text.name} />
              <p>{text.how}</p>
              <p className="targets">{t.targets(s.areas.map((a) => t.areas[a]))}</p>
            </details>
          </li>
        );
      })}
    </ul>
  );
}
