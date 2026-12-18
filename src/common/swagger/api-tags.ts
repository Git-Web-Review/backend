/**
 * Every tag the OpenAPI document groups operations under. Declared once so a
 * controller cannot invent a typo'd tag that would show up as an extra,
 * undocumented section in the spec.
 */
export const ApiTag = {
  Auth: "auth",
  Health: "health",
  Users: "users",
  Reviews: "reviews",
  Snippets: "snippets",
  ReviewFields: "review-fields",
  ProjectDefaultReviewers: "project-default-reviewers",
  ProjectOwners: "project-owners",
  Notifications: "notifications",
  GitwebUrlRules: "gitweb-url-rules",
  CommitLogLinkRules: "commit-log-link-rules",
  SnippetLinkRules: "snippet-link-rules",
  Settings: "settings",
  Admin: "admin",
} as const;

export type ApiTagName = (typeof ApiTag)[keyof typeof ApiTag];

/**
 * Tag descriptions rendered at the top of each Swagger UI section. Keeping them
 * next to the tag names means a new tag cannot be added without explaining what
 * it covers.
 */
export const API_TAG_DESCRIPTIONS: Record<ApiTagName, string> = {
  [ApiTag.Auth]:
    "Obtaining an access token. Humans sign in through Firebase; agents and CI exchange service account credentials here.",
  [ApiTag.Health]: "Unauthenticated liveness probe.",
  [ApiTag.Users]:
    "The caller's own profile, settings and avatar, plus read-only access to other users' avatars.",
  [ApiTag.Reviews]:
    "The core resource: reviews created from a git-web link, their commits, diffs, comments and acknowledgements.",
  [ApiTag.Snippets]:
    "Commits, patches and git-web links saved to be read and shared without a review. Deleted after a week without visits.",
  [ApiTag.ReviewFields]:
    "Admin-defined custom fields (ticket link, release, ...) that every review can carry.",
  [ApiTag.ProjectDefaultReviewers]:
    "Admin-defined reviewers added to every new review of a project.",
  [ApiTag.ProjectOwners]:
    "Admin-defined project owners, who see and manage every review of their projects.",
  [ApiTag.Notifications]:
    "The caller's notification inbox and its seen state.",
  [ApiTag.GitwebUrlRules]:
    "Admin-defined rules that turn a git-web URL into the repository coordinates the backend clones.",
  [ApiTag.CommitLogLinkRules]:
    "Admin-defined rules that turn patterns found in commit messages into clickable links.",
  [ApiTag.SnippetLinkRules]:
    "Admin-defined rules that turn a snippet's repository into links to its files and lines.",
  [ApiTag.Settings]:
    "Instance-wide settings and branding. Admins write them; every signed-in user reads the branding.",
  [ApiTag.Admin]:
    "Instance administration: users, admin grants, service accounts and broadcast notifications.",
};
