# Role Hierarchy Documentation

This document defines the role hierarchy for the EvntHub platform.

## Role Levels

### Level 1: Super Admin
- **Creation:** Hardcoded by developer (not created via signup)
- **Permissions:**
  - Full platform control
  - Creates/approves Organizations (universities, companies)
  - Creates/approves Org Admins (Uni Admins)
  - Approves Hosts without an organization
  - Can manage all users across the platform

### Level 2: Org Admin (University Admin)
- **Creation:** Created by Super Admin only (not via signup)
- **Permissions:**
  - Manages their organization
  - Verifies students affiliated with their organization
  - Approves hosts within their organization
  - Can create events for their organization

### Level 3: Host
- **Creation:** Available at signup (requires approval before account is active)
- **Approval:**
  - Approved by Org Admin (if org exists)
  - Approved by Super Admin (if no org exists)
- **Permissions:**
  - Can create events after approval
  - Manages their own events
  - Access to event analytics

### Level 4: Professor (Placeholder - Future)
- **Status:** Under construction
- **Notes:** Will have special permissions for academic events

### Level 4: University Host (Placeholder - Future)
- **Status:** Under construction
- **Notes:** Similar to Host but scoped to university context

### Level 5: Student
- **Creation:** Available at signup
- **Verification:**
  - Signs up with university email (auto-detect from domain)
  - OR selects university from dropdown
  - Needs verification by Uni Admin
- **Permissions:**
  - Can attend events
  - Can connect with other users
  - Special access to university-specific events

### Level 6: User / Professional
- **Creation:** Default role at signup
- **Verification:** Auto-verified, no special permissions
- **Permissions:**
  - Can attend events
  - Can connect with other users
  - Can later add student affiliation

## Verification Statuses

- `pending` - Awaiting verification
- `verified` - Verified by appropriate admin
- `rejected` - Verification rejected (with reason)

## Future Considerations

- Professor role implementation
- University Host distinction from regular Host
- Organization types (university, company, community)
- Department-level permissions within organizations
