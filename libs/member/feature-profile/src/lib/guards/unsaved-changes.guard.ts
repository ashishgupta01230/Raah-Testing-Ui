import { CanDeactivateFn } from '@angular/router';
import { EditProfileComponent } from '../edit-profile/edit-profile.component';

export const unsavedChangesGuard: CanDeactivateFn<EditProfileComponent> = (component) => {
  if (!component || !component.hasUnsavedChanges()) {
    return true;
  }
  return window.confirm('You have unsaved changes. Leave without saving?');
};
