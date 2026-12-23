# HOMEGROUND PARTY — COMPLETE BOARD GAME SYSTEM IN AN LAC TEMPLE

## 1. Project Objective

Implement a complete, fully functional board game system within the existing An Lac Temple environment of Homeground Party.

The system must support:

- Six independent stone gaming tables.
- International Chess.
- Xiangqi.
- Gomoku.
- Go.
- Human-versus-human matches.
- Human-versus-AI matches.
- Four genuine AI difficulty levels.
- Global chat invitations.
- Automatic player transportation.
- Character seating.
- NPC opponents.
- Spectator seating and dedicated spectator interfaces.
- Optional countdown clocks.
- Independent match duration timers.
- Private AI move suggestions.
- Official real-world game rules.
- Lightweight 2D gameplay interfaces.
- Interface designs based on the supplied reference images.

The primary development priorities are:

1. Correct and complete game rules.
2. Strong and realistic game-specific AI.
3. Stable multiplayer synchronization.
4. Functional and intuitive gameplay.
5. Visual consistency with the supplied reference images.
6. Lightweight 2D rendering.
7. Smooth desktop and mobile performance.
8. Preservation of existing Homeground Party functionality.
9. Efficient development token and computational resource consumption.

Do not prioritize highly detailed graphics over gameplay quality.

The final implementation must be a complete functional game system, not a visual demonstration or incomplete prototype.

---

## 2. Mandatory Git Backup and Development Branch

Before implementing the board game system, inspect the current Git repository.

Identify the current working branch, repository status, existing commits, and uncommitted user changes.

Preserve the current Homeground Party project state before making modifications.

Perform the following steps:

1. Inspect the current Git repository status.
2. Identify the current stable or user-approved project version before board game development.
3. Preserve all existing source code and uncommitted user changes.
4. Inspect files before staging them.
5. Ensure credentials, API keys, environment variables, private configuration files, and sensitive information are not accidentally committed.
6. Create an appropriate backup commit of the current project state if necessary and safe.
7. Create a Git tag named `stable-before-board-games` referencing the preserved project state.
8. Create and switch to a development branch named `feature/an-lac-board-games`.
9. Perform all subsequent board game development exclusively on this development branch.
10. Confirm that the backup reference and development branch have been created successfully.

Do not overwrite existing branches or tags without explicit user approval.

Do not discard existing user changes.

Do not use destructive Git operations.

Do not merge the development branch into the main branch without explicit approval.

Do not deploy the implementation to production or modify the existing Render production deployment without explicit approval.

If the repository contains unresolved conflicts, sensitive uncommitted files, or another condition preventing a safe backup, report the issue before proceeding with destructive or irreversible actions.

The existing production version must remain unaffected during development.

---

## 3. Mandatory Codebase Analysis and Graphify Integration

Before writing, modifying, or deleting implementation code, analyze the existing Homeground Party architecture.

If Graphify is available in the current workspace, use it to identify relevant modules, dependencies, architectural relationships, and integration points.

Inspect the existing systems responsible for:

- Project architecture and dependencies.
- An Lac Temple environment construction.
- Existing environment coordinates and orientation.
- Architectural objects and environmental materials.
- Character models and skeletons.
- Character animations.
- Character movement.
- Collision detection.
- Proximity-based interactions.
- Character seating and standing.
- Camera management.
- Global chat.
- Interactive chat messages.
- Multiplayer networking.
- Player synchronization.
- Authentication and player identification.
- Environment transitions and teleportation.
- Server-side architecture.
- Database architecture.
- Moderation systems.
- Responsive user interfaces.
- Desktop and mobile compatibility.
- Resource loading and performance optimization.
- Hosting and deployment configuration.

Reuse existing systems whenever possible.

Do not create duplicate character controllers, networking systems, chat systems, authentication systems, or camera systems when compatible implementations already exist.

Use targeted source-code inspection after identifying relevant modules.

Avoid repeatedly scanning unrelated project files.

If Graphify is unavailable, continue using appropriate source-code inspection tools.

Establish the existing project baseline, including known issues, available tests, and current performance where measurable.

---

## 4. Mandatory Implementation Planning and Token Efficiency

Create a detailed implementation plan before beginning development.

Save the complete project specification in:

`BOARD_GAMES_SPEC.md`

Maintain a persistent implementation checklist and progress report in:

`BOARD_GAMES_PROGRESS.md`

The progress document must contain:

- Completed implementation phases.
- Current implementation phase.
- Remaining tasks.
- Relevant modified files.
- Important architectural decisions.
- Selected game engines.
- Selected rulesets.
- Reference-image design requirements.
- Test results.
- Known issues.
- Technical blockers.
- Required next actions.

Update the progress document after completing each implementation phase.

Optimize token consumption without compromising functionality, correctness, security, or maintainability.

Follow these requirements:

- Use Graphify when available.
- Avoid repeatedly reading the entire codebase.
- Inspect only relevant files when targeted inspection is sufficient.
- Reuse existing systems and proven libraries.
- Reuse established game engines.
- Avoid unnecessarily implementing advanced engines from scratch.
- Avoid redundant explanations and repeated analysis.
- Avoid unnecessarily verbose terminal output.
- Run targeted tests during individual implementation phases.
- Run comprehensive regression tests at appropriate integration milestones.
- Record important decisions so future sessions can resume efficiently.
- Avoid unrelated refactoring.
- Avoid rewriting existing working functionality.
- Save progress before reaching context or usage limits.
- Resume from saved progress instead of restarting implementation.

Do not use token optimization as a reason to:

- Omit mandatory functionality.
- Simplify official game rules.
- Weaken AI difficulty levels.
- Ignore supplied interface references.
- Skip necessary testing.
- Introduce security vulnerabilities.
- Reduce multiplayer reliability.

Implement each phase sequentially.

After each phase:

1. Run relevant tests.
2. Check for runtime errors.
3. Verify compatibility with existing functionality.
4. Check for performance regressions.
5. Fix detected implementation issues.
6. Update the implementation checklist.

Continue through all phases unless a genuine technical blocker requires user intervention.

---

## 5. Board Game Area Location

Create a dedicated board game area within the existing An Lac Temple environment.

The area must be located in the currently empty land on the right side of the covered walkway pavilion when facing the main temple hall.

This is the same side as the Guan Yin statue.

Carefully inspect the existing environment coordinates and orientation before placing new objects.

Do not place the gaming area on the opposite side of the temple.

Construct exactly six stone gaming tables.

### Environmental requirements

- Arrange the six tables in a balanced and organized layout.
- Maintain sufficient distance between tables.
- Provide adequate walking space.
- Preserve existing pathways.
- Do not obstruct buildings, statues, vegetation, or interactive objects.
- Match the traditional architectural style of An Lac Temple.
- Reuse compatible existing stone materials.
- Avoid unnecessary decorative geometry.
- Avoid expensive visual effects.
- Ensure that the new area looks like a natural part of the temple.

Each table must contain:

- One stone gaming table.
- Two opposing player seats.
- Additional stone seats for spectators.

Determine appropriate spectator seat counts according to available space.

Ensure correct seat positioning and character orientation.

Prevent character clipping through tables, seats, or nearby environmental objects.

Assign each table a unique identifier from Table 1 to Table 6.

All six tables must support independent simultaneous game sessions.

---

## 6. Mandatory Separation of 3D Environment and 2D Board Games

Separate the board game system into two independent visual layers.

### Layer A — Existing 3D environment

The following elements remain three-dimensional:

- An Lac Temple environment.
- Stone gaming tables.
- Stone seats.
- Player characters.
- NPC opponents.
- Spectator characters.
- Floating table information panels.

### Layer B — Dedicated 2D board game interface

The following elements must be rendered inside a lightweight 2D interface:

- Actual board positions.
- All game pieces.
- Piece selection.
- Legal move indicators.
- Stone placement.
- Piece captures.
- Move highlights.
- Game-specific visual feedback.
- Player countdown clocks.
- Match duration.
- Gameplay controls.
- Spectator board viewing.

Do not create 3D models for individual game pieces.

Do not render actual game pieces on physical stone tables.

Do not require players to select game pieces through 3D raycasting.

Do not require a dedicated top-down 3D gameplay camera.

All actual board game interactions must take place inside the dedicated 2D interface.

This architecture is mandatory for reducing graphical complexity, development token consumption, GPU usage, memory consumption, and rendering overhead.

---

## 7. Decorative Board Patterns on Physical Stone Tables

Every unoccupied stone table must initially have a completely empty stone surface.

Do not permanently display board markings or game pieces.

After a player confirms the selected game type, display a simple decorative board pattern directly on the stone table surface.

### International Chess

- Standard 8 × 8 checkerboard.
- Alternating light and dark squares.

### Xiangqi

- Nine vertical lines.
- Ten horizontal lines.
- Central river.
- Both palaces.
- Diagonal palace markings.
- Vietnamese river labels “SỞ HÀ” and “HÁN GIỚI”.

### Gomoku

- Standard 15 × 15 grid.

### Go

- Standard 19 × 19 grid.
- Traditional star points.

The decorative patterns only indicate the type of game being played.

The physical stone table must not display:

- Actual game pieces.
- Current board positions.
- Piece movement animations.
- Captured pieces.
- Legal move indicators.
- Winning sequences.
- Private AI suggestions.

The decorative pattern must remain static throughout the match.

Do not update the physical table texture after each move.

Reuse four shared static board textures across all six tables.

Use lightweight procedural textures, CanvasTexture, or another efficient static rendering method compatible with the existing architecture.

Display the decorative board only after the game configuration has been confirmed.

When the table is released:

- Hide or remove the decorative board pattern.
- Restore the original empty stone surface.
- Release unnecessary session-specific resources.

---

## 8. Proximity-Based Table Interaction

Reuse the existing proximity-based interaction system in An Lac Temple.

When a character approaches an available stone gaming table, display:

“E - Chơi cờ ở bàn này”

When the player presses E, open the board game configuration panel.

On mobile devices, provide an equivalent touch interaction button.

When a character approaches a table where a match is already in progress, display:

“E - Xem trận cờ”

When activated, allow the character to enter spectator mode.

The interaction system must:

- Detect the nearest eligible table.
- Display the appropriate interaction according to the table state.
- Prevent overlapping interaction prompts.
- Hide prompts outside the interaction range.
- Prevent accidental activation of unrelated temple interactions.
- Prevent multiple configuration panels from opening simultaneously.
- Prevent unauthorized access to reserved player seats.
- Prevent players from joining incompatible simultaneous activities.

Reuse existing interaction behavior and visual styling wherever possible.

---

## 9. Board Game Configuration Interface and Mandatory Reference Image-Based Design

Create a compact, responsive board game configuration interface.

All player-facing text must be displayed in Vietnamese.

### 9.1. Mandatory use of supplied reference images

Use all relevant supplied reference images as the primary visual design references when implementing the board game configuration and selection panels.

Carefully inspect the supplied images before implementing the interfaces.

Identify the intended layout, visual hierarchy, component styling, and interaction structure shown in each reference image.

Reproduce the relevant visual characteristics as closely as possible, including:

- Overall panel layout.
- Panel proportions.
- Panel dimensions.
- Panel positioning.
- Internal spacing.
- Background colors.
- Background transparency.
- Border colors.
- Border thickness.
- Border radius.
- Typography.
- Font sizes.
- Font weights.
- Text alignment.
- Section headings.
- Button shapes.
- Button sizes.
- Button positions.
- Selection cards.
- Selection indicators.
- Selected and unselected states.
- SVG icons.
- Close-button appearance.
- Close-button positioning.
- Visual hierarchy.
- Grouping of configuration options.
- Confirmation button placement.

Use the supplied reference images to design the following interfaces:

- Game type selection.
- Opponent type selection.
- AI difficulty selection.
- Time control selection.
- Countdown duration selection.
- Match configuration panels.
- Match confirmation controls.
- Related selection dialogs.

When multiple reference images are provided, identify which image corresponds to each interface or interface state.

Use the corresponding reference image rather than applying an unrelated generic layout.

Maintain visual consistency between all selection panels.

Maintain compatibility with the existing An Lac Temple design language.

The supplied reference images must be treated as primary visual specifications, not merely optional inspiration.

Do not arbitrarily redesign an interface when a corresponding reference image has been supplied.

Do not introduce unrelated colors, oversized components, unnecessary decorations, or substantially different layouts.

### 9.2. Functional recreation of reference designs

Recreate the supplied interface designs using the existing frontend framework, HTML, CSS, lightweight SVG components, or other appropriate frontend technologies.

Do not use the supplied screenshots themselves as static backgrounds.

Do not create non-interactive screenshot-based interfaces.

Every button, selection card, option, input, and confirmation control must be fully functional.

Where the reference images do not show a required functional element, design the missing element using the same visual language.

Where a reference image contains a different label or outdated functionality, preserve its relevant visual design while implementing the functional requirements of this specification.

If a reference image conflicts with a mandatory gameplay requirement, preserve the gameplay requirement and adapt the interface using the closest compatible visual design.

### 9.3. Responsive reference-image adaptation

Adapt the supplied reference designs for:

- Desktop computers.
- Laptops.
- Tablets.
- Mobile phones.
- Narrow browser windows.

Preserve the original visual proportions and layout characteristics wherever practical.

Do not unnecessarily enlarge interface panels.

Ensure that:

- All controls remain accessible.
- Text remains readable.
- Touch targets remain usable.
- Panels fit within the viewport.
- Selection options do not overlap.
- Confirmation buttons remain accessible.
- Existing Homeground Party functional buttons are not unnecessarily obstructed.
- Opening an interface does not trigger unwanted mobile browser zooming.

### 9.4. Game type selection

Provide four options:

- “Cờ vua” — International Chess.
- “Cờ tướng” — Xiangqi.
- “Cờ caro” — Gomoku.
- “Cờ vây” — Go.

All four games must be fully functional.

Use the supplied game-selection reference images to determine the layout and visual styling of these options.

### 9.5. Opponent selection

Provide two options:

- “Đấu với người”.
- “Đấu với máy”.

Use the corresponding supplied reference design.

### 9.6. AI difficulty selection

When “Đấu với máy” is selected, display:

- “Dễ”.
- “Trung bình”.
- “Khó”.
- “Kiện tướng”.

Hide AI difficulty settings when human-versus-human mode is selected.

Use the supplied reference images to determine the visual arrangement and selected-state styling.

### 9.7. Time control selection

Provide:

- “Không bấm thời gian”.
- “Bấm thời gian”.

When timed mode is selected, display available countdown clock settings.

Follow the supplied reference design for time selection controls.

### 9.8. Confirmation controls

Provide:

- “Bắt đầu” for AI matches.
- “Mời người chơi” for human-versus-human matches.
- A close button consistent with the supplied reference design and existing temple interface.

Do not begin a match until the required configuration has been completed and confirmed.

If the player closes the configuration panel before confirmation, release any temporary reservation and restore the previous table state.

### 9.9. Reference-image design priority

The supplied reference-image requirements take priority over previous generic visual design instructions for the configuration and selection panels.

Preserve all mandatory:

- Gameplay requirements.
- Functional requirements.
- Accessibility requirements.
- Responsive design requirements.
- Security requirements.
- Performance requirements.

If a required reference image is unavailable or cannot be inspected, report the missing reference instead of claiming that the design has been reproduced accurately.

---

## 10. Dedicated 2D Gameplay Interface

When a participant begins a match:

1. Automatically assign the appropriate player seat.
2. Position the character correctly.
3. Play the existing seated animation.
4. Open the dedicated 2D gameplay interface.
5. Display the complete current board position.
6. Enable authorized gameplay interactions.

The 2D interface must contain:

- Game type.
- Participant names.
- Opponent type.
- AI difficulty, when applicable.
- Current turn.
- Complete interactive board.
- Independent match duration.
- Individual countdown clocks, when enabled.
- Game-specific status information.
- “Xin thua” button.
- “Rời bàn” button.
- “Gợi ý nước cờ” button for eligible multiplayer matches.

Use a compact interface inspired by the supplied Xiangqi reference screenshot and any additional supplied gameplay reference images.

If corresponding gameplay reference images are supplied, follow their visual design as closely as possible.

The interface must remain readable and comfortable on desktop and mobile devices.

Do not require the camera to move into a top-down view of the physical stone table.

The existing 3D camera may remain in an appropriate seated viewing position.

Temporarily prevent normal character movement while the player is actively seated at the gaming table.

Preserve access to appropriate existing chat and interface functions.

Prevent board game input from triggering unrelated character movement, camera movement, or temple interactions.

---

## 11. Lightweight 2D Board and Game Piece Design

All four games must use simple, clean, recognizable 2D graphics.

Do not use realistic or highly detailed graphics.

Do not use external GLTF, GLB, OBJ, or FBX game piece models.

### 11.1. International Chess

Generate:

- A standard 8 × 8 chessboard.
- Alternating light and dark squares.
- A complete set of 32 pieces.
- Correct initial piece positions.
- Six recognizable piece types.

Use simple 2D SVG icons or equivalent lightweight graphics for:

- King.
- Queen.
- Rook.
- Bishop.
- Knight.
- Pawn.

Clearly distinguish white and black pieces.

Use simple traditional chess piece silhouettes.

Maintain correct board orientation.

Ensure that the queen and king are positioned correctly.

Highlight:

- Selected pieces.
- Legal destinations.
- The most recent move.
- Check.
- Checkmate.
- Promotion choices.
- Other applicable game conditions.

Do not create 3D chess piece models.

### 11.2. Xiangqi

Use a traditional flat 2D Xiangqi board matching the supplied reference screenshot as closely as possible.

The design must include:

- A warm beige or light wooden background.
- Nine vertical lines.
- Ten horizontal lines.
- Both palaces.
- Diagonal palace markings.
- Central river.
- “SỞ HÀ” and “HÁN GIỚI” labels.
- A complete set of 32 pieces.
- Correct initial piece positions.

Represent every game piece as a simple 2D circle.

Each piece must contain:

- A light-colored circular background.
- Two thin circular outlines.
- One traditional Chinese character centered inside the circle.

Use red outlines and red characters for the red side.

Use black outlines and black characters for the black side.

Use the following traditional Chinese characters.

Red side:

- 帥 — General.
- 仕 — Advisor.
- 相 — Elephant.
- 馬 — Horse.
- 車 — Chariot.
- 炮 — Cannon.
- 兵 — Soldier.

Black side:

- 將 — General.
- 士 — Advisor.
- 象 — Elephant.
- 馬 — Horse.
- 車 — Chariot.
- 砲 — Cannon.
- 卒 — Soldier.

Reuse the same circular drawing component for all pieces.

Only change the character and side color.

Ensure reliable Chinese character rendering across Windows, macOS, Android, and iOS.

Use an appropriate shared font resource or lightweight SVG paths if necessary.

Do not create:

- Cylindrical 3D pieces.
- Engraved geometry.
- Extruded text.
- Complex ornaments.
- Individual 3D models.

### 11.3. Gomoku

Generate:

- A standard 15 × 15 board.
- Clearly visible grid lines.
- An initially empty board.

Represent game pieces as simple flat black and white circles.

Place stones accurately at grid intersections.

Use a thin outline where necessary for visibility.

Highlight:

- The most recently placed stone.
- The winning sequence.
- Applicable game status.

Do not use 3D stones, reflections, realistic materials, or complex textures.

### 11.4. Go

Generate:

- A standard 19 × 19 board.
- Correctly positioned traditional star points.
- An initially empty board unless an explicitly supported handicap configuration requires otherwise.

Reuse the same 2D stone rendering component used by Gomoku.

Adjust stone sizes according to the board dimensions.

Represent stones as simple black and white circles.

Display captures by removing the corresponding stones.

Support visual indicators for:

- The most recent move.
- Selected dead stones.
- Scoring.
- Territory or area information when required.

Do not create a separate high-detail stone model system.

---

## 12. Shared 2D Rendering Architecture

Implement reusable 2D board-rendering components for all four games.

Use the existing frontend framework, lightweight SVG, Canvas 2D, or efficient HTML/CSS rendering according to the existing architecture.

Reuse:

- Static board backgrounds.
- Board drawing functions.
- Chess piece graphics.
- Xiangqi piece drawing components.
- Gomoku and Go stone components.
- Fonts.
- Selection indicators.
- Move indicators.
- Shared interface components.

Use the same board-rendering components for active participants and spectators.

Distinguish permissions through explicit participant and spectator modes.

Maintain independent logical game states for each table.

Do not share mutable game states between independent matches.

Keep authoritative game logic separate from visual rendering.

Update the visible board only when its visual state changes.

Update countdown clocks and match duration independently from board rendering.

Do not recreate the entire board every second merely to update timers.

Do not continuously render hidden gameplay interfaces.

When an interface is reopened, load the latest authoritative game state.

The 3D environment must not require a live visual representation of every move occurring across all six tables.

Only players and spectators who open a corresponding 2D interface need to render its complete live board position.

---

## 13. Gameplay Input and Move Validation

Support both mouse and touchscreen input.

For International Chess and Xiangqi:

- Select an authorized game piece.
- Highlight the selected piece.
- Highlight legal destinations.
- Select a destination.
- Submit the proposed move.
- Validate the move.
- Update the board after authoritative confirmation.
- Remove captured pieces when applicable.

For Gomoku and Go:

- Select a valid grid intersection.
- Display an appropriate placement preview.
- Submit the proposed placement.
- Validate the move.
- Update the board after authoritative confirmation.
- Remove captured Go stones when required.

Provide clear visual feedback for:

- Selected pieces.
- Legal moves.
- Invalid moves.
- Current turn.
- Most recent move.
- Captures.
- Check.
- Checkmate.
- Winning sequences.
- Game completion.

Do not allow:

- Illegal moves.
- Duplicate moves.
- Out-of-turn moves.
- Movement of an opponent's pieces.
- Placement on occupied intersections.
- Unauthorized game-state modifications.
- Additional moves after a match has ended.

The authoritative rules engine must validate every move.

Do not use visual piece positions as the source of truth.

Use simple 2D movement animations only when they improve readability without introducing unnecessary rendering overhead.

---

## 14. Player-versus-Player Mode

When a player selects “Đấu với người” and confirms the configuration:

- Reserve the selected table.
- Assign the inviting player to the appropriate seat.
- Display the corresponding decorative board pattern.
- Create a multiplayer game invitation.
- Publish the invitation in the existing global chat channel.

Example:

“[Tên người chơi] đang mời bạn chơi Cờ tướng tại bàn số 3 – Chùa An Lạc. [Tham gia]”

The invitation must contain:

- Inviting player's name.
- Selected game type.
- Table number.
- Location.
- Selected time control.
- Clickable “Tham gia” action.

The invitation must be visible to eligible players through the existing global chat system.

### 14.1. Accepting an invitation

When another player clicks “Tham gia”:

1. Validate that the invitation exists.
2. Validate that the invitation has not expired.
3. Validate that the inviting player remains available.
4. Validate that the table has an available opponent seat.
5. Validate that the accepting player is not participating in another incompatible activity.
6. Atomically reserve the opponent seat.
7. Use the existing environment transition system if necessary.
8. Automatically transport the accepting character to a safe position beside the correct table.
9. Assign the accepting player to the opponent seat.
10. Orient both characters toward each other.
11. Close the invitation.
12. Initialize the authoritative game session.
13. Open the appropriate 2D gameplay interface for both participants.
14. Begin the match when both participants are ready.

Do not bypass existing authentication, moderation, or environment access restrictions.

Only one opponent may successfully accept an invitation.

Use server-authoritative validation and atomic reservation operations to prevent simultaneous acceptance conflicts.

### 14.2. Waiting for an opponent

Display:

“Đang chờ đối thủ”

above the corresponding table.

The inviting player may remain seated while waiting.

Do not start the match duration timer or individual countdown clocks until the match officially begins.

### 14.3. Invitation cancellation

Invalidate invitations when:

- The inviting player leaves.
- The invitation is cancelled.
- The invitation expires.
- Another player successfully accepts.
- The table becomes unavailable.
- The inviting player disconnects and does not reconnect within the applicable grace period.

Update the corresponding chat invitation so it can no longer be accepted.

Apply appropriate rate limits to prevent invitation spam.

---

## 15. Player-versus-AI Mode

When a player selects “Đấu với máy”, provide four genuine AI difficulty levels.

Generate a temporary NPC opponent using an existing compatible character model.

The NPC must:

- Sit on the opposing player seat.
- Face the table naturally.
- Use existing compatible seated animations.
- Remain visible to nearby players and spectators.
- Remain synchronized with the match session.
- Avoid interfering with existing character animations.
- Be removed when the game session is released.

The NPC does not need detailed hand animations or physical game piece movement animations.

All actual AI moves must appear inside the 2D board interface.

The AI must calculate moves using the actual board state and selected game rules.

Do not use a shared random-move algorithm for all four games.

### 15.1. Easy — “Dễ”

The AI must:

- Use limited search resources.
- Apply basic position evaluation.
- Recognize simple threats.
- Recognize basic offensive and defensive opportunities.
- Occasionally select suboptimal but legal moves.
- Provide an accessible beginner experience.

### 15.2. Medium — “Trung bình”

The AI must:

- Evaluate multiple candidate moves.
- Recognize common tactical threats.
- Balance offensive and defensive strategies.
- Anticipate basic opponent responses.
- Make fewer strategic mistakes than Easy difficulty.
- Demonstrate noticeably stronger gameplay.

### 15.3. Hard — “Khó”

The AI must:

- Use deeper search and stronger evaluation.
- Recognize tactical combinations and traps.
- Evaluate potential opponent responses.
- Recognize positional advantages.
- Anticipate dangerous positions.
- Minimize unnecessary mistakes.
- Adapt to the current stage of the game.
- Demonstrate substantially stronger gameplay than Medium difficulty.

### 15.4. Grandmaster — “Kiện tướng”

Grandmaster must be the strongest available AI difficulty.

The objective is to provide advanced competitive gameplay resembling the strategic and tactical decision-making of a highly skilled professional player, within the capabilities of the selected engine and available computational resources.

The Grandmaster AI must:

- Perform highly detailed analysis of the current board position.
- Evaluate multiple candidate moves.
- Analyze possible future move sequences.
- Calculate complex tactical combinations.
- Recognize long-term positional advantages.
- Anticipate opponent threats and strategic intentions.
- Evaluate defensive and offensive alternatives.
- Apply advanced opening, middle-game, and endgame strategies where applicable.
- Recognize sacrifices, traps, forced sequences, and strategic exchanges where applicable.
- Use substantially greater search resources than the other difficulty levels.
- Avoid intentionally introducing weak moves.
- Select the strongest move found within the available computational budget.
- Adapt its calculation strategy to the remaining time in timed matches.

Grandmaster difficulty must not be implemented merely by increasing response delays.

The four difficulty levels must represent genuine differences in playing strength.

Use genuine advanced game-specific engines or appropriately sophisticated search and evaluation systems.

Do not claim verified professional or Grandmaster-level playing strength without supporting evaluation results.

---

## 16. Recommended AI Engines and Algorithms

Evaluate appropriate established AI engines for each game.

Reuse proven engines instead of unnecessarily implementing advanced engines from scratch.

### 16.1. International Chess

Recommended engine:

- Stockfish with WebAssembly support.

Use supported engine settings such as:

- Skill level.
- Search depth.
- Node limits.
- Search time.
- Strength limitations.
- Evaluation resources.

Use the strongest practical configuration for Grandmaster difficulty.

### 16.2. Xiangqi

Recommended engine:

- Pikafish or another compatible advanced Xiangqi engine.

Use game-specific search and evaluation.

Ensure compatibility with the selected Xiangqi ruleset.

### 16.3. Gomoku

Use an established advanced Gomoku engine or an appropriately sophisticated implementation combining techniques such as:

- Minimax.
- Alpha-Beta Pruning.
- Iterative Deepening.
- Threat-Space Search.
- Victory by Continuous Four search.
- Victory by Continuous Threat search.
- Transposition Tables.
- Zobrist Hashing.
- Move ordering.
- Pattern recognition.
- Candidate move filtering.
- Advanced position evaluation.

Grandmaster difficulty must analyze complex offensive and defensive threat sequences.

### 16.4. Go

Recommended engine:

- KataGo or another advanced Go engine.

Where appropriate, use:

- Monte Carlo Tree Search.
- Neural-network-assisted evaluation.
- Policy evaluation.
- Value evaluation.
- Territory estimation.
- Advanced move selection.

Evaluate the existing hosting environment before selecting the final Go engine integration.

If an advanced Go engine cannot operate efficiently in the browser, evaluate an appropriate server-side AI service.

Do not assume that the existing Render hosting configuration can support unrestricted KataGo computation.

### 16.5. Engine integration requirements

Before integrating external engines:

- Verify architecture compatibility.
- Verify supported platforms.
- Review licensing requirements.
- Review redistribution requirements.
- Review browser and WebAssembly support.
- Evaluate CPU and memory requirements.
- Evaluate deployment requirements.
- Determine whether model files or engine binaries are required.
- Determine whether additional infrastructure is necessary.

Prefer dedicated board game engines that do not require paid large language model API calls for each move.

Normal gameplay and AI move suggestions should not depend on OpenAI API token consumption.

Do not silently replace an unavailable advanced engine with a weak algorithm while continuing to label it Grandmaster.

If genuine technical limitations prevent the requested AI strength, report the limitation and required infrastructure.

Do not purchase paid services, upgrade hosting plans, or create external billing commitments without explicit user approval.

---

## 17. AI Performance and Computational Resource Management

AI calculations must never block the main rendering thread.

Use appropriate combinations of:

- Web Workers.
- WebAssembly.
- Asynchronous processing.
- Dedicated worker processes.
- Server-side AI services.

AI calculations must not cause:

- Character movement freezing.
- Animation interruptions.
- Camera freezing.
- Chat delays.
- Interface unresponsiveness.
- Significant FPS drops.
- Multiplayer synchronization problems.
- Browser crashes.
- Excessive memory consumption.
- Uncontrolled server CPU usage.

Implement configurable computational budgets for each game and difficulty level.

Use interruptible searches and iterative deepening where supported.

Return the strongest legal move found within the permitted computational budget.

Do not load all four AI engines when a player enters An Lac Temple.

Use lazy loading.

Load the required engine only when needed.

Reuse compatible engine resources without mixing independent game states.

Cancel obsolete AI calculations when:

- A player resigns.
- A player leaves.
- A game ends.
- A session is invalidated.
- A board position changes.
- An AI request becomes obsolete.

Reject outdated AI responses.

Associate every AI request with the correct session identifier and board-state version.

Release unnecessary engine resources after use.

Implement appropriate concurrency limits so six simultaneous gaming tables cannot create uncontrolled AI workloads.

Ensure compatibility with desktop and mobile browsers, including Safari on iOS and macOS.

---

## 18. Optional Player Countdown Clocks

Allow players to select:

- “Không bấm thời gian”.
- “Bấm thời gian”.

When timed mode is selected, provide suggested initial time presets:

- 3 minutes.
- 5 minutes.
- 10 minutes.
- 15 minutes.
- 30 minutes.
- 60 minutes.
- Custom time.

Validate custom values.

Each participant must have an independent countdown clock.

Only the clock belonging to the participant whose turn it is may count down.

After a valid move:

1. Stop the current participant's countdown.
2. Update the current turn.
3. Start the opponent's countdown.
4. Synchronize the authoritative clock state.

When a participant runs out of time, declare that participant the loser, subject to mandatory game-specific timeout rules.

Apply the same time control conditions to human players and AI opponents.

Use server-authoritative timestamps and clock states for shared multiplayer sessions.

Do not rely solely on client-side JavaScript timers.

Prevent clock manipulation through:

- Browser refresh.
- Device time changes.
- Browser tab switching.
- Intentional disconnection.
- Client-side state modification.
- Interface closing and reopening.

In untimed matches, neither participant may lose merely because time has elapsed.

---

## 19. Independent Match Duration Timer

Implement a separate match duration timer.

This timer measures the total elapsed duration of the match and is completely independent of optional player countdown clocks.

The match duration timer must:

- Start when the match officially begins.
- Continue regardless of whose turn it is.
- Operate in both timed and untimed matches.
- Remain synchronized across participants and spectators.
- Stop when the match ends.
- Preserve the final duration in the match result.

Use the following display format:

“Thời gian trận đấu: 00:12:35”

Do not start the timer while waiting for an opponent.

Do not reset the timer when a player closes or reopens an interface.

Do not confuse total match duration with either participant's individual countdown clock.

---

## 20. Floating Information Above Each Table

After a player confirms the game configuration, display a compact floating information panel above the corresponding stone table.

Nearby players must be able to identify the game and match status without opening an interface.

Example AI match:

“Cờ caro”

“Đấu với AI - Dễ”

“Thời gian: 00:05:32”

Example Grandmaster match:

“Cờ tướng”

“Đấu với AI - Kiện tướng”

“Thời gian: 00:18:45”

Example multiplayer match:

“Cờ vua”

“Người chơi A vs Người chơi B”

“Thời gian: 00:10:25”

Example waiting state:

“Cờ vây”

“Đang chờ đối thủ”

The floating panel must:

- Be positioned above the correct table.
- Face the viewing camera.
- Remain readable from an appropriate distance.
- Use a compact visual design.
- Match the existing temple environment.
- Avoid overlapping nearby table information panels.
- Avoid unnecessarily obstructing the environment.
- Remain synchronized across nearby players.
- Update according to the current table state.
- Display elapsed match duration during active matches.
- Disappear when the table returns to its unoccupied state.

Use lightweight rendering and avoid unnecessary visual effects.

---

## 21. Character Seating and Camera Management

Reuse existing Homeground Party seating, animation, and camera systems.

When a participant begins a match:

- Assign the appropriate seat.
- Position the character correctly.
- Orient the character toward the table.
- Play the existing seated animation.
- Temporarily disable normal character movement.
- Open the 2D gameplay interface.

The AI opponent must use an appropriate opposing seat.

Spectators must use separate spectator seats.

Do not create a new independent character controller.

Do not require a dedicated top-down 3D gameplay camera.

Do not create a separate 3D gameplay scene.

The existing environment camera may remain in an appropriate seated viewing position.

When a participant or spectator leaves:

- Restore normal character movement.
- Restore previous camera behavior if modified.
- Restore appropriate interaction controls.
- Release the corresponding seat.
- Position the character safely beside the table.

Prevent clipping and duplicate seat occupancy.

---

## 22. Spectator System and Dedicated 2D Spectator Interface

When a character approaches an active gaming table, display:

“E - Xem trận cờ”

Provide an equivalent mobile touch interaction.

When the player chooses to spectate:

1. Validate spectator seat availability.
2. Assign an available spectator seat.
3. Automatically seat the character.
4. Open the dedicated 2D spectator interface.
5. Load the complete current board state.
6. Subscribe to real-time match updates.

The spectator interface must use the same 2D board-rendering components as the active participant interface.

Its visual design must resemble the normal gameplay board, including the supplied Xiangqi reference style and any additional corresponding spectator reference images.

Spectators must be able to view:

- The complete board.
- All current game pieces.
- Subsequent moves in real time.
- Captured pieces.
- Participant names.
- Game type.
- AI difficulty, when applicable.
- Current turn.
- Countdown clocks, when enabled.
- Total match duration.
- Applicable game status.
- Final match result.

The spectator interface must operate in read-only mode.

Spectators must not be able to:

- Move game pieces.
- Place stones.
- Submit participant game actions.
- Modify the board state.
- Request AI move suggestions.
- Access another participant's private AI suggestions.
- Pause or terminate the match.
- Resign on behalf of a participant.
- Modify match settings.
- Occupy an active participant's seat.

Spectator participation must not interrupt the match.

When a spectator joins an existing match, immediately load the complete current board state.

Do not require spectators to have witnessed previous moves.

### 22.1. Closing the spectator interface

Provide a close button.

Closing the interface must:

- Hide the 2D board.
- Preserve the spectator's seated state.
- Avoid interrupting the match.
- Avoid releasing the seat unintentionally.

Provide an appropriate action to reopen the spectator interface while seated.

When reopened, load the latest authoritative board position.

Do not continuously render the hidden interface.

### 22.2. Leaving spectator mode

Provide a separate “Rời bàn” button.

When selected:

- Close the spectator interface.
- Release the spectator seat.
- Restore normal character movement.
- Restore previous camera behavior if necessary.
- Safely position the character beside the table.
- Remove unnecessary event subscriptions.

Spectators may leave freely without affecting the ongoing match.

---

## 23. Private AI Move Suggestion System

During human-versus-human matches, provide:

“Gợi ý nước cờ”

Each participant may successfully use this feature only once per match.

The suggestion must be generated by the corresponding game-specific AI engine using the actual authoritative board position.

When a participant requests a suggestion:

1. Validate that the match is active.
2. Validate the requesting participant's identity.
3. Validate that the participant is authorized.
4. Validate that it is the participant's turn.
5. Validate that the suggestion allowance has not been consumed.
6. Capture the current authoritative board state.
7. Associate the request with the current session and board-state version.
8. Analyze the position using the corresponding AI engine.
9. Determine an appropriate legal move.
10. Verify that the suggestion remains valid.
11. Privately display the suggestion to the requesting participant.

For International Chess and Xiangqi:

- Highlight the recommended piece.
- Highlight its recommended destination.

For Gomoku and Go:

- Highlight the recommended stone placement.
- Support a pass recommendation in Go when appropriate.

Do not automatically execute the suggested move.

Do not display the suggestion on the physical stone table.

Do not expose the suggestion to the opponent or spectators.

Display the remaining allowance:

“Gợi ý: 1/1”

After successful use:

“Gợi ý: 0/1”

Disable the suggestion button after the allowance has been consumed.

Store suggestion usage on the server.

Prevent allowance restoration through:

- Browser refresh.
- Reconnection.
- Interface reopening.
- Client-side state modification.

If the calculation fails or becomes obsolete before delivery, do not consume the allowance.

Prevent duplicate concurrent suggestion requests.

The suggestion calculation must not pause either participant's countdown clock.

This feature must only be available in human-versus-human matches.

Do not enable it in human-versus-AI matches.

---

## 24. Official Real-World Game Rules

Implement each game according to a clearly identified recognized real-world ruleset.

Verify the applicable current rules before implementation.

Do not simplify the rules merely to reduce development complexity.

Keep game rules independent from:

- 3D rendering.
- 2D rendering.
- Character controls.
- Camera systems.
- User interfaces.
- AI engines.
- Networking transport.

### 24.1. International Chess

Follow the current FIDE Laws of Chess, adapting physical tournament procedures appropriately for online gameplay.

Implement:

- Correct movement rules for all pieces.
- Legal move validation.
- Check.
- Checkmate.
- Castling.
- En passant.
- Pawn promotion.
- Stalemate.
- Threefold repetition.
- Fivefold repetition.
- Fifty-move rule.
- Seventy-five-move rule.
- Dead positions.
- Applicable draw claims.
- Applicable automatic draw conditions.
- Resignation.
- Applicable timeout results.

Correctly distinguish between conditions requiring a draw claim and conditions automatically terminating the match.

### 24.2. Xiangqi

Follow a clearly identified recognized current Xiangqi competition ruleset.

Implement:

- Correct movement rules for every piece.
- Palace restrictions.
- River restrictions.
- Horse-leg blocking.
- Elephant-eye blocking.
- Cannon movement and capture mechanics.
- Flying General restrictions.
- Check.
- Checkmate.
- Stalemate loss conditions.
- Perpetual check restrictions.
- Perpetual chase restrictions.
- Applicable repetition rules.
- Applicable draw conditions.
- Resignation.
- Timeout conditions.

Do not treat Xiangqi stalemate as International Chess stalemate.

Do not invent simplified repetition or perpetual chase rules.

### 24.3. Gomoku

Use standard freestyle Gomoku as the initial default ruleset.

Use a 15 × 15 board.

Implement:

- Two participants alternating turns.
- Black playing first.
- Placement on unoccupied intersections.
- Victory when a participant forms five or more consecutive stones horizontally, vertically, or diagonally.
- Previously placed stones remaining fixed.
- A draw when the board is completely filled without a winning sequence.
- Resignation.
- Timeout conditions.

Do not mix freestyle Gomoku with Renju forbidden-move rules or exact-five variants.

Clearly identify the selected ruleset in the game information.

### 24.4. Go

Use a recognized current Chinese Go ruleset with area scoring as the initial default.

Use a standard 19 × 19 board.

Implement:

- Alternating black and white turns.
- Liberties.
- Connected stone groups.
- Stone captures.
- Ko.
- Applicable repetition restrictions.
- Suicide restrictions.
- Passing turns.
- Game termination procedures after consecutive passes.
- Dead stone identification.
- Territory and area scoring.
- Appropriate komi.
- Resignation.
- Timeout conditions.
- Final score calculation.
- Scoring confirmation for multiplayer matches.

Provide a mechanism for resolving disagreements over dead stones.

If participants disagree about the final position, provide an appropriate continuation or resolution mechanism consistent with the selected ruleset.

Do not declare a winner based solely on captured stone counts.

### 24.5. Authoritative validation

All moves and results must be validated by the authoritative rules engine.

Ensure that AI engines, multiplayer validation, spectator rendering, and result calculation use compatible representations of the same game state.

Do not rely on visual board objects as the source of truth.

---

## 25. Resignation and Leaving the Table

Provide:

- “Xin thua”.
- “Rời bàn”.

### 25.1. Resignation

When an active participant selects “Xin thua”, display:

“Bạn có chắc chắn muốn xin thua trận cờ này không?”

After confirmation:

- End the match.
- Declare the opponent the winner.
- Stop countdown clocks.
- Stop the match duration timer.
- Cancel pending AI calculations.
- Reject additional game actions.
- Display the final result.

### 25.2. Leaving an unfinished match

When an active participant selects “Rời bàn” during an unfinished match, display:

“Trận cờ chưa kết thúc. Nếu rời bàn, bạn sẽ bị xử thua. Bạn có muốn tiếp tục không?”

After confirmation:

- End the match.
- Declare the opponent the winner.
- Record the termination reason.
- Close the participant interface.
- Release the appropriate seat.
- Restore normal character controls.

Do not allow intentional abandonment without an appropriate recorded result.

### 25.3. Leaving before a match begins

If the player is waiting for an opponent:

- Allow the player to leave freely.
- Cancel the invitation.
- Release the table reservation.
- Remove the decorative board pattern.
- Do not record a loss.

### 25.4. Spectators

Spectators may leave freely without affecting the match.

### 25.5. Unexpected disconnections

Provide a configurable reconnection grace period for unexpected multiplayer disconnections.

If a participant reconnects within the permitted period:

- Restore the existing session.
- Restore the assigned seat.
- Restore the current board state.
- Restore the appropriate clock state.
- Restore the remaining suggestion allowance.
- Restore the gameplay interface when appropriate.

Prevent duplicate player identities and duplicate seat occupancy.

Do not reset the match, clocks, or suggestion allowance during reconnection.

Apply a clearly documented disconnection policy consistent with the selected time control and game rules.

---

## 26. Match Result Interface

When a match ends, display a compact result panel containing:

- Game type.
- Participant names.
- Opponent type.
- AI difficulty, when applicable.
- Final result.
- Total match duration.
- Termination reason.
- Final score, when applicable.

Use Vietnamese result labels:

- “Chiến thắng”.
- “Thất bại”.
- “Hòa”.

Use appropriate termination reasons, such as:

- “Chiếu hết”.
- “Hết thời gian”.
- “Đối thủ xin thua”.
- “Đối thủ rời bàn”.
- “Đối thủ mất kết nối”.
- “Đủ năm quân liên tiếp”.
- “Kết thúc tính điểm”.

Only display reasons applicable to the actual game and result.

Provide:

- “Chơi lại”.
- “Rời bàn”.

For multiplayer rematches, require confirmation from both participants.

Reset the following when a new match begins:

- Board state.
- Piece positions.
- Current turn.
- Countdown clocks.
- Match duration.
- AI calculation state.
- Suggestion allowances.
- Match result.
- Game-specific temporary state.

Do not allow previous session state to affect a new match.

When the table is released, restore its original empty stone appearance.

---

## 27. Multiplayer Synchronization and Table State Management

All six stone tables must support independent simultaneous sessions.

Implement a dedicated state management system for each table.

Suggested states:

- IDLE.
- CONFIGURING.
- WAITING_FOR_OPPONENT.
- IN_PROGRESS.
- SCORING.
- FINISHED.
- RESETTING.

Define valid state transitions.

Prevent invalid transitions.

Assign a unique session identifier to every match.

Maintain an appropriate board-state version or sequence number.

Synchronize relevant information across authorized clients:

- Table availability.
- Table state.
- Session identifier.
- Player seat occupancy.
- Spectator seat occupancy.
- Selected game type.
- Opponent type.
- AI difficulty.
- Selected ruleset.
- Current board position.
- Current turn.
- Match duration.
- Countdown clocks.
- Active invitations.
- Game-specific state.
- Match results.

Use server-authoritative validation for shared game sessions.

Nearby characters who are not playing or spectating should receive only the information necessary to display:

- Table occupancy.
- Decorative board type.
- Character seating.
- NPC presence.
- Floating table information.
- Match status.

Do not require every nearby client to continuously render or receive unnecessary detailed board updates for all six tables.

Provide complete board-state snapshots when a participant or spectator opens a corresponding interface.

Ensure that late-joining spectators can immediately view the correct current board position.

Keep private information accessible only to authorized participants.

Prevent:

- Race conditions.
- Duplicate sessions.
- Duplicate seat reservations.
- Unauthorized moves.
- Out-of-turn actions.
- Client-side manipulation.
- Invalid state transitions.
- Outdated messages overwriting newer states.
- Actions from previous sessions affecting new sessions.

Reuse the existing multiplayer networking architecture wherever possible.

Do not unnecessarily replace the existing server or networking framework.

---

## 28. User Interface Design and Mobile Compatibility

All board game interfaces must follow the existing An Lac Temple design language and the supplied visual reference images.

For configuration and selection panels, the supplied reference images are the primary visual specifications.

For gameplay and spectator interfaces, use the corresponding supplied board game reference images where available.

For interface elements without a supplied reference, use:

- Compact panels.
- Appropriate semi-transparent surrounding interface elements.
- Colors consistent with the temple.
- Existing typography.
- Existing button styles.
- Consistent SVG icons.
- Existing close-button styling.
- Appropriate spacing.
- Responsive layouts.

The actual 2D board must maintain sufficient contrast and readability.

The Xiangqi interface must follow the warm beige traditional visual style of the supplied reference screenshot.

Avoid:

- Oversized panels.
- Unnecessary decorative elements.
- Expensive visual effects.
- Excessive animations.
- Unnecessary shadows.
- Reflections.
- Complex textures.

Ensure that:

- The complete board fits within the available viewport.
- Touch targets remain usable.
- Important gameplay controls remain accessible.
- Panels do not overlap existing functional buttons unnecessarily.
- Closing and opening interfaces does not cause unwanted mobile browser zooming.
- Touch interactions do not trigger unrelated character or camera movement.
- Chinese characters remain readable.
- All four board layouts work on desktop and mobile devices.
- Selection panels retain the relevant visual characteristics of the supplied reference images.

Preserve compatibility with Safari on iOS and macOS.

All player-facing text must remain in Vietnamese.

---

## 29. Rendering and Memory Optimization

Prioritize lightweight rendering throughout the implementation.

Mandatory restrictions:

- No individual 3D game piece meshes.
- No 3D chess piece models.
- No 3D Xiangqi pieces.
- No 3D Gomoku stones.
- No 3D Go stones.
- No external 3D game piece assets.
- No dynamic game piece textures on physical stone tables.
- No InstancedMesh-based game piece rendering.
- No 3D raycasting for selecting game pieces.
- No separate 3D gameplay scenes.
- No mandatory top-down 3D gameplay cameras.

Reuse four shared static decorative board textures across all six tables.

Reuse 2D board-rendering components.

Reuse 2D piece graphics.

Reuse fonts and drawing functions.

Reuse compatible interface components across configuration panels.

Avoid unnecessary high-resolution textures.

Avoid unnecessary GPU resource allocations.

Do not redraw hidden boards continuously.

Do not redraw static decorative table textures after each move.

Load game-specific interfaces and AI engines only when required.

Dispose of unused session-specific resources.

Preserve shared resources still required by other active sessions.

Remove obsolete event listeners and networking subscriptions.

Prevent memory leaks during repeated matches and rematches.

Ensure that six simultaneous matches do not create unnecessary graphical workloads.

---

## 30. Security and Multiplayer Integrity

Validate important game actions on the server.

Do not trust client-side values for:

- Player identity.
- Table ownership.
- Seat occupancy.
- Current turn.
- Move legality.
- Countdown clocks.
- Match results.
- Suggestion allowances.
- Invitation validity.
- Session identifiers.
- Board-state versions.

Apply appropriate validation, authorization, and rate limiting.

Prevent players from participating in multiple incompatible active matches simultaneously.

Prevent player impersonation.

Prevent unauthorized modification of another table's game state.

Prevent spectators from submitting participant actions.

Prevent AI suggestion requests from becoming an unlimited external analysis service.

Do not expose:

- Sensitive server configuration.
- Engine credentials.
- API keys.
- Private player information.

Preserve existing authentication, moderation, and access-control systems.

Do not weaken existing security controls to simplify implementation.

---

## 31. Code Architecture and Maintainability

Organize the board game system into independent maintainable modules.

Separate responsibilities for:

- Environmental placement.
- Stone table construction.
- Decorative board patterns.
- Table proximity interactions.
- Seat management.
- Configuration and selection interfaces.
- Shared 2D board rendering.
- Chess piece graphics.
- Xiangqi piece graphics.
- Shared Gomoku and Go stone graphics.
- International Chess rules.
- Xiangqi rules.
- Gomoku rules.
- Go rules.
- AI engine integration.
- AI difficulty configuration.
- AI worker management.
- Multiplayer invitations.
- Multiplayer synchronization.
- Authoritative game validation.
- Countdown clocks.
- Match duration.
- Spectator management.
- Private move suggestions.
- Gameplay input.
- User interfaces.
- Match result handling.
- Session management.
- Resource cleanup.
- Automated testing.

Adapt the module structure to the existing Homeground Party architecture.

Do not impose an incompatible directory structure.

Do not place the entire board game system inside one oversized JavaScript file.

Avoid unnecessary duplication.

Use centralized configuration where appropriate for:

- Table coordinates.
- Seat positions.
- Spectator capacity.
- Interaction distances.
- AI difficulty settings.
- AI computational budgets.
- Time control presets.
- Invitation expiration.
- Reconnection grace periods.
- Interface settings.
- Shared visual design tokens.

Document important architectural decisions.

---

## 32. Mandatory Phased Implementation Plan

Implement the system in the following phases.

### Phase 1 — Git safety, analysis, and architecture

- Inspect Git status.
- Preserve the current project state.
- Create the stable backup reference.
- Create the development branch.
- Analyze the existing project.
- Use Graphify if available.
- Identify relevant modules.
- Inspect all supplied reference images.
- Identify the interface corresponding to each reference image.
- Evaluate rules libraries and AI engines.
- Evaluate hosting limitations.
- Establish baseline tests and performance.
- Create the specification and progress documents.

### Phase 2 — Environmental construction

- Locate the correct area in An Lac Temple.
- Construct six stone tables.
- Construct player seats.
- Construct spectator seats.
- Implement collision compatibility.
- Verify character accessibility.
- Verify environmental appearance.

### Phase 3 — Shared interaction and rendering infrastructure

- Implement table identifiers.
- Implement table states.
- Implement proximity interactions.
- Implement table reservations.
- Implement seating.
- Implement configuration panels based on the supplied reference images.
- Implement responsive selection interfaces.
- Implement four static decorative board patterns.
- Implement shared 2D board-rendering infrastructure.
- Implement participant and spectator interface modes.
- Verify visual consistency with the supplied references.

### Phase 4 — International Chess

- Implement the 2D board.
- Implement simple SVG piece graphics.
- Integrate or implement official rules.
- Implement move validation.
- Implement promotion and special moves.
- Implement draw and termination conditions.
- Run targeted rule tests.

### Phase 5 — Xiangqi

- Implement the traditional 2D board.
- Implement circular Chinese-character pieces.
- Match the supplied reference style.
- Integrate or implement official rules.
- Implement legal move validation.
- Implement repetition and perpetual chase rules.
- Run targeted rule tests.

### Phase 6 — Gomoku

- Implement the 15 × 15 board.
- Implement shared 2D stone rendering.
- Implement placement validation.
- Implement winning sequence detection.
- Implement draw conditions.
- Run targeted rule tests.

### Phase 7 — Go

- Implement the 19 × 19 board.
- Reuse shared stone rendering.
- Implement liberties and connected groups.
- Implement captures.
- Implement Ko and repetition restrictions.
- Implement passing.
- Implement scoring.
- Implement dead stone confirmation.
- Run targeted rule tests.

### Phase 8 — AI integration

- Integrate the appropriate game-specific engines.
- Implement four difficulty levels for each game.
- Implement lazy loading.
- Implement worker-based or server-side computation.
- Implement computational budgets.
- Implement cancellation.
- Implement concurrency management.
- Test genuine difficulty differences.
- Verify Grandmaster configurations.
- Verify hosting and browser compatibility.

### Phase 9 — Multiplayer and invitations

- Implement authoritative game sessions.
- Implement global chat invitations.
- Implement invitation acceptance.
- Implement automatic transportation.
- Implement atomic seat reservations.
- Implement real-time synchronization.
- Implement board-state snapshots.
- Test simultaneous invitation acceptance.
- Test disconnections and reconnections.

### Phase 10 — Additional gameplay systems

- Implement countdown clocks.
- Implement independent match duration.
- Implement floating table information.
- Implement 2D spectator interfaces.
- Implement spectator seat management.
- Implement private AI move suggestions.
- Implement resignation.
- Implement leaving the table.
- Implement match results.
- Implement rematches.

### Phase 11 — Integration testing and optimization

- Test all four games.
- Test all four AI difficulty levels.
- Test six simultaneous tables.
- Test mixed AI and multiplayer sessions.
- Test spectator interfaces.
- Compare configuration interfaces with supplied reference images.
- Verify functional selection controls.
- Test mobile devices.
- Test Safari compatibility where available.
- Test resource cleanup.
- Test server performance.
- Test rendering performance.
- Test existing Homeground Party functionality.
- Fix detected issues.

### Phase 12 — Final verification and documentation

- Review every requirement.
- Verify the implementation checklist.
- Verify reference-image design compliance.
- Document modified files.
- Document newly created files.
- Document dependencies.
- Document AI engines.
- Document selected rulesets.
- Document licensing requirements.
- Document deployment configuration.
- Document hosting requirements.
- Document remaining technical limitations.
- Provide final test results.
- Confirm that production deployment has not been modified without approval.

Do not mark a phase as complete unless its mandatory functionality has been implemented and appropriately verified.

---

## 33. Mandatory Testing and Acceptance Criteria

### 33.1. Environment

Verify that:

- Exactly six stone tables exist.
- All tables are located in the correct area.
- The area is on the right side of the covered walkway when facing the main hall.
- The area is on the same side as the Guan Yin statue.
- Tables match the temple architecture.
- Existing pathways remain accessible.
- Characters do not clip through tables or seats.
- Player seats work correctly.
- Spectator seats work correctly.

### 33.2. Decorative board patterns

Verify that:

- Unoccupied tables remain completely empty.
- The correct decorative board appears after game confirmation.
- The decorative board contains no game pieces.
- Physical table textures remain static during matches.
- Decorative textures are reused.
- Tables return to their original empty appearance when released.

### 33.3. Reference-image interface compliance

Verify that:

- All supplied relevant reference images have been inspected.
- Each selection panel follows its corresponding reference design.
- Panel layouts and proportions are consistent with the supplied images.
- Colors, borders, spacing, typography, buttons, and selection indicators follow the reference designs.
- All selection options are functional.
- Selected and unselected states are clearly distinguishable.
- Close buttons and confirmation controls work correctly.
- Interfaces are recreated as functional frontend components rather than static screenshots.
- Required controls absent from the reference images follow the same visual language.
- Responsive adaptations preserve the intended visual design.
- Interfaces remain usable on narrow screens.

Where browser testing and screenshot capture are available, compare the implemented interfaces visually against the supplied reference images.

Report any necessary deviations and explain why they were required.

### 33.4. Gameplay

Verify that:

- All four games are fully playable.
- All board layouts are correct.
- All game pieces are correct.
- Chinese characters render correctly.
- Legal moves are accepted.
- Illegal moves are rejected.
- Special rules work correctly.
- Game termination conditions work correctly.
- Final results are correctly calculated.
- Mouse input works.
- Touchscreen input works.

### 33.5. AI

Verify that:

- Easy difficulty works.
- Medium difficulty works.
- Hard difficulty works.
- Grandmaster difficulty works within the supported computational environment.
- Difficulty levels demonstrate genuine differences in playing strength.
- AI calculations do not freeze the environment.
- AI calculations can be cancelled.
- Outdated AI responses are rejected.
- Engine resources are released appropriately.
- Concurrent AI workloads remain controlled.

### 33.6. Multiplayer

Verify that:

- Invitations appear correctly in global chat.
- Invitations contain accurate information.
- Clicking an invitation transports the player to the correct table.
- Simultaneous invitation acceptance is handled correctly.
- Unauthorized moves are rejected.
- Board states remain synchronized.
- Reconnection restores the correct session.
- Disconnections follow the documented policy.

### 33.7. Timers

Verify that:

- Timed matches operate correctly.
- Untimed matches operate correctly.
- Countdown clocks remain independent.
- Only the active participant's clock runs.
- Timeout results follow the selected ruleset.
- Match duration remains independent.
- All timers stop when the match ends.

### 33.8. Spectators

Verify that:

- Spectators can join active matches.
- Spectator seats are assigned correctly.
- The 2D spectator interface opens correctly.
- Spectators receive the current board state.
- Spectators receive real-time updates.
- Spectators cannot modify the match.
- Spectators cannot access private suggestions.
- Closing the interface preserves the seated state.
- Reopening the interface restores the latest board position.
- Spectators can leave freely.

### 33.9. AI suggestions

Verify that:

- Each multiplayer participant receives one successful private suggestion per match.
- Suggestions use the actual current board position.
- Suggestions are legal.
- Suggestions are not automatically executed.
- Opponents cannot see private suggestions.
- Spectators cannot see private suggestions.
- Refreshing does not restore consumed suggestions.
- Reconnection does not restore consumed suggestions.
- Failed or obsolete suggestions do not incorrectly consume allowances.

### 33.10. Session management

Verify that:

- Resignation works.
- Leaving unfinished matches produces the appropriate result.
- Leaving before a match starts does not count as a loss.
- Rematches reset all required state.
- NPC opponents are removed.
- Player seats are released.
- Spectator seats are released.
- Temporary resources are cleaned up.
- Previous sessions cannot modify new sessions.

### 33.11. Rendering and performance

Verify that:

- No individual 3D game piece meshes are created.
- No external 3D game piece models are loaded.
- Static decorative textures are not updated after moves.
- Hidden board interfaces are not continuously rendered.
- Timer updates do not unnecessarily redraw the board.
- Shared graphics are reused.
- Repeated matches do not cause memory leaks.
- Six simultaneous tables operate independently.
- Existing rendering performance remains acceptable.
- Mobile interfaces remain responsive.

### 33.12. Existing project compatibility

Verify that:

- Existing character movement remains functional.
- Existing character animations remain functional.
- Existing chat remains functional.
- Existing authentication remains functional.
- Existing temple interactions remain functional.
- Existing administrator functionality remains functional.
- Existing plaza functionality remains functional.
- Existing cinema functionality remains functional.
- Existing environment transitions remain functional.
- No significant unrelated regressions are introduced.

Use automated unit tests for game rules.

Use integration tests for sessions, clocks, permissions, and networking.

Use practical browser testing for interface behavior and 3D environmental integration.

Use deterministic test positions and established engine test cases where appropriate.

Do not claim that a test passed unless it was actually executed successfully.

If a browser, device, hosting environment, reference image, or external engine cannot be tested, explicitly report that limitation.

---

## 34. Preservation of Existing Homeground Party Features

Do not remove, replace, break, or unnecessarily modify unrelated existing functionality.

Preserve:

- Existing An Lac Temple environment.
- Main temple hall.
- Guan Yin statue.
- Existing covered walkways.
- Existing architectural structures.
- Existing environmental objects.
- Existing temple interactions.
- Existing character models.
- Existing character animations.
- Existing movement systems.
- Existing camera systems.
- Existing chat systems.
- Existing authentication.
- Existing moderation systems.
- Existing administrator functionality.
- Existing environment transitions.
- Existing plaza functionality.
- Existing cinema functionality.
- Existing user interfaces.
- Existing responsive behavior.
- Existing production deployment.

Only modify existing systems where necessary for integration.

Do not perform unrelated redesigns.

Do not perform unrelated refactoring.

If an architectural change is genuinely required, explain why it is necessary and minimize its impact.

---

## 35. Technical Blockers and Infrastructure Limitations

If a genuine technical blocker prevents implementation, report:

- The exact affected requirement.
- The technical reason.
- The attempted solutions.
- The required dependency.
- The required configuration.
- The required infrastructure.
- The safest available resolution.

Pay particular attention to:

- Advanced Go engine computational requirements.
- KataGo model files.
- WebAssembly compatibility.
- Safari compatibility.
- Existing Render hosting limitations.
- CPU and memory constraints.
- Concurrent AI workloads.
- External engine licensing.
- Missing or inaccessible reference images.

Do not conceal incomplete functionality.

Do not label an unfinished feature as completed.

Do not silently substitute weak AI for the requested Grandmaster difficulty.

Do not claim accurate reference-image reproduction without inspecting the corresponding image.

Do not make unauthorized purchases or production infrastructure changes.

Continue with independent implementation phases when possible without concealing blocked requirements.

---

## 36. Final Implementation Requirements

Implement the complete functional board game system.

Do not omit:

- Any of the six stone tables.
- Any of the four board games.
- Any of the four AI difficulty levels.
- Player-versus-player functionality.
- Player-versus-AI functionality.
- Global chat invitations.
- Automatic transportation.
- Player seating.
- NPC opponents.
- Spectator seating.
- Dedicated 2D spectator interfaces.
- Dedicated 2D gameplay interfaces.
- Reference-image-based configuration and selection interfaces.
- Static decorative board patterns.
- Optional countdown clocks.
- Independent match duration.
- Floating table information.
- Private AI move suggestions.
- Official game rules.
- Resignation.
- Leaving the table.
- Rematches.
- Multiplayer synchronization.
- Security.
- Resource cleanup.
- Performance optimization.
- Testing.

Do not implement individual 3D game pieces.

Do not display actual game pieces on physical stone tables.

Do not update physical table textures after each move.

The physical stone tables only display static decorative board patterns.

All actual game pieces and live game positions must be displayed exclusively inside the dedicated 2D gameplay and spectator interfaces.

The supplied reference images must be used as the primary visual design specifications for the corresponding configuration and selection panels.

Recreate the reference designs as fully functional and responsive interfaces.

Prioritize correctness, maintainability, security, realistic AI playing strength, stable multiplayer behavior, visual consistency, and smooth performance over implementation speed.

After implementation, provide a comprehensive final report containing:

1. Summary of completed functionality.
2. Git backup commit and tag information.
3. Development branch information.
4. List of modified files.
5. List of newly created files.
6. List of installed dependencies.
7. List of integrated AI engines.
8. Selected ruleset for each game.
9. Implemented AI difficulty configurations.
10. Rendering architecture.
11. Reference-image interface implementation summary.
12. Visual comparison results and necessary design deviations.
13. Server and deployment requirements.
14. Licensing requirements.
15. Automated test results.
16. Browser compatibility test results.
17. Performance evaluation results.
18. Remaining technical limitations.
19. Final implementation checklist.
20. Instructions for reviewing and testing the development branch.
21. Confirmation that the main branch and production deployment have not been modified without explicit approval.

Ensure that every mandatory requirement has been implemented and appropriately verified before declaring the entire task complete.

Begin by safely preserving the existing project state, creating the development branch, analyzing the existing Homeground Party codebase, inspecting the supplied reference images, and preparing the phased implementation plan.