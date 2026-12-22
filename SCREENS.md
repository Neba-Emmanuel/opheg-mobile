# Screen implementation map

All 20 original screen references have native React Native implementations. Route names are preserved in `src/navigation.ts`; `src/CentralApp.tsx` registers each component. `design-spec.json` preserves reference headings, controls and color tokens. The old HTML folder is no longer needed at runtime or for development.

This is a **route inventory**, not confirmation that every planned workflow is implemented. The import route provides preparation notes rather than spreadsheet ingestion. The form route now provides typed versioned publication, offline collection and uploaded collection review; earlier specification notes remain accessible. See [ALIGNMENT-AUDIT.md](ALIGNMENT-AUDIT.md) for the review against the shared planning conversation.

| Reference / route | Component | Implementation file |
| --- | --- | --- |
| staff_sign_in | SignInScreen | src/screens/FieldScreens.tsx |
| home_dashboard | HomeScreen | src/screens/ProgrammeScreens.tsx |
| projects | ProjectsScreen | src/screens/ProgrammeScreens.tsx |
| project_detail | ProjectDetailScreen | src/screens/ProgrammeScreens.tsx |
| project_wizard | ProjectWizardScreen | src/screens/ProgrammeScreens.tsx |
| data_hub | DataHubScreen | src/screens/DataScreens.tsx |
| spreadsheet_import_wizard | ImportWizardScreen | src/screens/DataScreens.tsx |
| form_builder | FormBuilderScreen / FormsScreen | src/forms/FormsScreen.tsx |
| insights_analysis_builder | InsightsScreen | src/screens/DataScreens.tsx |
| health_outreach_encounter | EncounterScreen / EncounterView | src/encounter/EncounterScreen.tsx |
| laboratory_queue | LaboratoryScreen | src/screens/OperationsScreens.tsx |
| kumba_district_supervision | SupervisionScreen | src/screens/OperationsScreens.tsx |
| meal_indicators | MealScreen | src/screens/OperationsScreens.tsx |
| finance_grants | FinanceScreen | src/screens/OperationsScreens.tsx |
| people_partners | PeopleScreen | src/screens/PeopleScreen.tsx |
| document_library | DocumentsScreen | src/screens/OperationsScreens.tsx |
| governance_safeguarding | GovernanceScreen | src/screens/OperationsScreens.tsx |
| research_exports | ResearchScreen | src/screens/OperationsScreens.tsx |
| settings_dictionaries | SettingsScreen | src/screens/SettingsScreen.tsx |
| more_modules | MoreScreen | src/screens/OperationsScreens.tsx |

The shared shell includes phone safe areas, a connectivity badge, tab navigation, a back stack and Android back-button support. `src/ui.tsx` provides reusable cards, buttons, fields, chips, status badges, metrics and charts using the reference palette. Logos are local copies from the website frontend; provenance is in `assets/README.md`.

The redesigned workspace uses a blue-and-green palette, navy dashboard hero, illustrated fieldwork artwork, coloured action tiles, project summary cards, numbered encounter steps and focused input states. `src/WorkspaceDesign.tsx` contains the reusable screen compositions. `src/SideMenu.tsx` provides the hamburger navigation and Settings entry; the menu is available in the main shell and hidden on the login screen, supports backdrop dismissal and Android Back, and respects reduced motion. Splash and onboarding remain unchanged. Dashboard visual review used clearly labelled sample props in a temporary local entry, which was removed; runtime screens continue to use actual workspace data.

Search fields use the shared `SearchBar` with a magnifier, rounded blue surface, focus state and clear action. Encounter project selection and the current-project switcher use `ProjectSelect` in a reusable `BottomSheet`: searchable full project names, explicit selection, empty results, scrolling, safe-area padding and keyboard avoidance. Sheets close on selection, backdrop, close button or Android Back; animation respects reduced motion. Opening or dismissing a project sheet does not change encounter fields. New encounters still start blank and retain all seven collection steps.

Settings groups account, offline status, preferences and access guidance into compact rows, with a navy profile card and blue-and-green accents. Connection details, offline management, searchable recent encounters, language selection, regional defaults, dictionaries, access guidance, audit information and sign-out confirmation open in bottom sheets. Sync and sign-out use the existing controller operations; errors remain visible in the active sheet. Counts describe the latest locally loaded encounters, not whole-account totals. The language sheet switches between English and French and saves the choice on the device for offline use. Region and currency retain the existing Africa/Douala and XAF defaults. The welcome tour still replays the existing onboarding flow. UI review used a temporary sample-only entry, removed before export.

## Connected workspace

`src/WorkspaceContext.tsx` replaces the sample provider with authenticated API access. Project snapshots and the single pending workspace mutation are stored in encrypted SQLite per account. `src/screens/WorkspaceModule.tsx` supplies real record forms, pagination, versioned actions and permission states to the module screens. `PeopleScreen.tsx` manages actual project assignments. `ProgrammeScreens.tsx` handles project creation and current project data; `DataScreens.tsx` handles real record definitions/import-source registers and scoped encounter counts.

The existing encounter queue and volunteer sign-in remain in `CentralContext.tsx`, `store.ts` and `sync.ts`. Encounters now carry the selected project ID. Legacy unassigned queued payloads remain compatible with the server.

All 20 routes remain registered. The old sample records/provider have been removed. Restricted approvals require staff grants as well as project membership. CSV row processing, file upload/download, research extracts and safeguarding case reports require separate workflows and are not simulated as completed actions.

See `../opheg-backend/CENTRAL-SETUP.md` for rollout and API contracts. The database setup and final production deployment are required before authenticated live use. The preview API build was created successfully.

## Launch flow

`src/intro/LaunchFlow.tsx` coordinates the native splash and three-page animated introduction, with reduced-motion support and replay from Settings. Replaying leaves the current workspace and in-memory field form mounted.


The standard encounter retains Registration, Vitals, Clerking, Consultation, Lab and Referral as dedicated steps, followed by Review. It includes optional measurements, explicit recent-choice shortcuts, anonymous code generation and direct editing from the review summary. Standard encounter autosaves run in `CentralContext.tsx` through `src/encounter/draftCoordinator.ts`; completion invalidates stale writes before clearing the draft. New encounters always start blank, as requested. Published custom forms retain their separate version-specific manual drafts.
