"use client";
/** The three-question first-run setup that turns the example household into the visitor's own. */
import { useId, useState } from "react";
import type { Profile } from "@/core/types";
import { useT } from "../useT";
import { RadioFieldset } from "./FormFields";
import { LocalitySelect } from "./LocalitySelect";

const WHO_KEYS = ["adults", "kids", "elders", "both"] as const;
const MOVE_KEYS = ["car", "two_wheeler", "metro", "home"] as const;
type Who = (typeof WHO_KEYS)[number];
type Move = (typeof MOVE_KEYS)[number];

const WHO: Record<Who, Profile["members"]> = {
  adults: { infants: 0, children: 0, adults: 2, seniors: 0 },
  kids: { infants: 0, children: 1, adults: 2, seniors: 0 },
  elders: { infants: 0, children: 0, adults: 2, seniors: 1 },
  both: { infants: 0, children: 1, adults: 2, seniors: 1 },
};

const MOVE: Record<Move, Profile["commute"]> = {
  car: { mode: "car", km: 12, daysPerWeek: 5 },
  two_wheeler: { mode: "two_wheeler", km: 12, daysPerWeek: 5 },
  metro: { mode: "metro", km: 12, daysPerWeek: 5 },
  home: { mode: "wfh", km: 0, daysPerWeek: 0 },
};

const LAST_STEP = 3;

interface Props {
  profile: Profile;
  onDone: (next: Profile) => void;
  onSkip: () => void;
}

interface ActionsProps {
  step: number;
  setStep: (step: number) => void;
  onFinish: () => void;
  onSkip: () => void;
}

/** Back, next or finish, and skip. */
function SetupActions({ step, setStep, onFinish, onSkip }: ActionsProps) {
  const { t } = useT();
  return (
    <div className="row setup-actions">
      {step > 1 && (
        <button type="button" className="btn btn-quiet" onClick={() => setStep(step - 1)}>
          {t("setup.back")}
        </button>
      )}
      {step < LAST_STEP ? (
        <button type="button" className="btn btn-primary" onClick={() => setStep(step + 1)}>
          {t("setup.next")}
        </button>
      ) : (
        <button type="button" className="btn btn-primary" onClick={onFinish}>
          {t("setup.finish")}
        </button>
      )}
      <button type="button" className="link-button" onClick={onSkip}>
        {t("setup.skip")}
      </button>
    </div>
  );
}

/** Three quick questions that turn the example household into yours. Everything else stays editable. */
export function QuickSetup({ profile, onDone, onSkip }: Props) {
  const { t } = useT();
  const uid = useId();
  const [step, setStep] = useState(1);
  const [area, setArea] = useState(profile.locality);
  const [who, setWho] = useState<Who>("both");
  const [move, setMove] = useState<Move>("two_wheeler");

  const finish = () =>
    onDone({ ...profile, locality: area, members: WHO[who], commute: MOVE[move] });

  return (
    <section className="setup" aria-labelledby={`${uid}-title`}>
      <h2 id={`${uid}-title`}>{t("setup.title")}</h2>
      <p className="setup-step">{t("setup.step", { n: step })}</p>
      {step === 1 && (
        <LocalitySelect
          id={`${uid}-area`}
          label={t("setup.area")}
          value={area}
          onChange={setArea}
        />
      )}
      {step === 2 && (
        <RadioFieldset
          className="choices"
          legend={t("setup.who")}
          name={`${uid}-who`}
          options={WHO_KEYS}
          value={who}
          text={(key) => t(`setup.who.${key}`)}
          onSelect={setWho}
        />
      )}
      {step === LAST_STEP && (
        <RadioFieldset
          className="choices"
          legend={t("setup.move")}
          name={`${uid}-move`}
          options={MOVE_KEYS}
          value={move}
          text={(key) => t(`setup.move.${key}`)}
          onSelect={setMove}
        />
      )}
      <SetupActions step={step} setStep={setStep} onFinish={finish} onSkip={onSkip} />
    </section>
  );
}
