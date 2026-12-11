import React from 'react';
import { api } from '../../services/api';
import ChangePasswordForm from '../../components/ChangePasswordForm';

export default function CompanySettings() {
  return (
    <ChangePasswordForm
      title="Company Security Settings"
      subtitle="Update your employer portal credentials and account access security."
      idPrefix="company"
      onSubmitPassword={api.changeCompanyPassword}
      successMessage="Company password updated successfully!"
    />
  );
}
