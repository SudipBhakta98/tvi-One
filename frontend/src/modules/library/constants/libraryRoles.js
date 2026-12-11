import { ROLES, DEPARTMENT_ROLES } from "../../../constants/roles";

// Roles that see the Component Library menu (Admin / Super User always pass `canSee` in AppLayout).
export const LIBRARY_ROLES = [...DEPARTMENT_ROLES.NPD, ROLES.SCM_MANAGER, ROLES.SCM_USER];
