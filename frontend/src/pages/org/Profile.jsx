import PasswordForm from "../../components/account/PasswordForm";
import ProfileForm from "../../components/account/ProfileForm";
import { PageHeader } from "../../components/ui/PageHeader";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { tr } from "../../i18n";

export default function OrgProfile() {
  useDocumentTitle(tr("Profil de l’organisation"));
  return (
    <>
      <PageHeader title={tr("Profil de l’organisation")} />
      <ProfileForm organization />
      <PasswordForm />
    </>
  );
}
