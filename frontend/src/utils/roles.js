export const ROLES = {
  CITIZEN: 'CITIZEN',
  OFFICER: 'OFFICER',
  STATE_ADMIN: 'STATE_ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
};

export const ROLE_LABELS = {
  CITIZEN: 'Citizen',
  OFFICER: 'Officer',
  STATE_ADMIN: 'State Admin',
  SUPER_ADMIN: 'Super Admin',
};

export function getRoleHomePath(role) {
  switch (role) {
    case ROLES.CITIZEN:
      return '/citizen';
    case ROLES.OFFICER:
      return '/officer';
    case ROLES.STATE_ADMIN:
    case ROLES.SUPER_ADMIN:
      return '/admin';
    default:
      return '/';
  }
}
