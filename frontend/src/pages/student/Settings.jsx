import React from 'react';
import { api } from '../../services/api';
import ChangePasswordForm from '../../components/ChangePasswordForm';

export default function StudentSettings() {
  return (
    <ChangePasswordForm
      title="Account Settings"
      subtitle="Manage your account security and password preferences."
      idPrefix="student"
      onSubmitPassword={api.changeStudentPassword}
      successMessage="Password updated successfully!"
    />
  );
}
