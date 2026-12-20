import HunterAvatar from "./HunterAvatar";
import { ORGANIZATION_AVATARS, STUDENT_AVATARS } from "../../utils/constants";
import { tr } from "../../i18n";

/** Choix de l'avatar : boutons radio, un dessin chacun. f : formulaire du profil. */
export default function AvatarPicker({ f, organization = false }) {
  return (
    <fieldset className="plain-fieldset field">
      <legend className="lab">{tr("Avatar")}</legend>
      <div className="avatar-picker">
        {(organization ? ORGANIZATION_AVATARS : STUDENT_AVATARS).map(([code, label]) => (
          <label key={code} className={organization ? "org" : undefined}>
            <input
              type="radio"
              name="avatar"
              className="sr-only"
              checked={f.values.avatar === code}
              onChange={() => f.set("avatar", code)}
            />
            <span className="pic">
              <HunterAvatar code={code} />
            </span>
            <span className="micro">{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
