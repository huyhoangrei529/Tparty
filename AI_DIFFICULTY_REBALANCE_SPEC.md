/goal Complete the following approved implementation specification, including all required improvements, verification, calibration, and documentation.

# HOMEGROUND PARTY — AI DIFFICULTY REBALANCING AND GRANDMASTER STRENGTH OPTIMIZATION

## 1. Project Objective and Authorization

The read-only AI difficulty investigation has been completed and reviewed.

I approve the implementation of the necessary AI difficulty balancing improvements based on `AI_DIFFICULTY_AUDIT.md`.

Apply these improvements to all four board games in the An Lac Temple environment:

- International Chess.
- Xiangqi.
- Gomoku.
- Go.

Establish four genuinely distinct AI difficulty levels representing different levels of human playing ability, while maximizing the strength of Grandmaster difficulty.

Do not interpret Easy as an absolute beginner who has just learned the rules.

Do not rebuild the existing board game system.

Proceed with actual implementation, testing, calibration, and documentation rather than producing another diagnostic report.

## 2. Existing Development Context

Use the following existing documents:

- `AI_DIFFICULTY_AUDIT.md` — primary diagnostic reference.
- `BOARD_GAMES_REPORT.md` — previous implementation and evaluation results.
- `BOARD_GAMES_SPEC.md` — original requirements.
- `BOARD_GAMES_PROGRESS.md` — implementation progress and checkpoints.

Continue working on:

`feature/an-lac-board-games`

Verify the current Git status and preserve all completed and uncommitted work.

Use existing Graphify analysis where available.

Before modifying source code, save this complete approved specification as:

`AI_DIFFICULTY_REBALANCE_SPEC.md`

Create a safe development checkpoint before making substantial changes.

Do not repeat the original codebase investigation or previous evaluations unnecessarily.

## 3. Mandatory Difficulty Philosophy

Difficulty must reflect actual playing strength, tactical awareness, strategic understanding, offensive capability, defensive capability, decision-making quality, and long-term calculation.

Do not differentiate difficulty levels solely through:

- Artificial response delays.
- Calculation time limits.
- Search depth limits.
- Search node limits.
- Neural network visit limits.

These parameters may contribute to difficulty balancing, but they must not be the only mechanisms when they fail to produce meaningful differences in playing strength.

Use game-specific difficulty policies.

The intended strength hierarchy is:

Easy < Medium < Hard < Grandmaster.

This hierarchy must be supported by actual aggregate playing-strength evidence.

It does not require every higher difficulty to win every individual game against a lower difficulty.

## 4. Easy — Ordinary Casual Player

Easy must represent an ordinary casual player who understands the rules and has basic practical playing experience.

It must not represent someone who has just learned the rules.

### Required capabilities

- Correctly follow all game rules.
- Recognize common tactical opportunities.
- Perform reasonable offensive and defensive moves.
- Recognize straightforward threats.
- Protect important pieces or positions.
- Exploit obvious opponent mistakes.
- Understand basic opening principles.
- Execute simple attacks and combinations.
- Perform basic counterattacks.
- Recognize simple traps.
- Make reasonable positional decisions.
- Demonstrate meaningful short-term calculation.

### Expected limitations

- May overlook less obvious tactical opportunities.
- May fail to recognize complex combinations.
- May make imperfect strategic decisions.
- May occasionally misjudge positional advantages.
- May overlook advanced traps.
- May fail to anticipate long-term threats.
- May make believable tactical or strategic mistakes.
- Does not consistently identify the strongest available move.

Easy must remain a competent, enjoyable, and reasonably challenging opponent for ordinary players.

Do not deliberately make Easy extremely weak.

Do not intentionally throw games.

Do not use illegal moves, meaningless randomness, or obvious artificial blunders as the primary difficulty mechanism.

## 5. Medium — Moderately Experienced Player

Medium must represent a player with a moderate amount of practical experience.

### Required capabilities

- Stronger tactical awareness than Easy.
- Better offensive and defensive coordination.
- More accurate threat recognition.
- Improved positional understanding.
- Recognition of common tactical combinations.
- Short-term and medium-term strategic planning.
- Effective counterattacks.
- Improved trap creation and recognition.
- More consistent exploitation of opponent mistakes.
- Better opening, middlegame, and endgame understanding where applicable.
- More accurate candidate move evaluation.
- More consistent selection of strong moves.

### Expected limitations

- May occasionally overlook advanced tactical combinations.
- May make strategic inaccuracies.
- May miscalculate complicated long-term variations.
- May occasionally choose reasonable but suboptimal moves.
- Must remain distinguishable from Hard in aggregate playing strength.

## 6. Hard — Highly Experienced and Skilled Player

Hard must represent a highly experienced player who has played the game for many years and possesses strong competitive ability.

### Required capabilities

- Advanced tactical calculation.
- Strong strategic and positional understanding.
- Effective offensive planning.
- Accurate and reliable defensive play.
- Strong counterattacking ability.
- Recognition and creation of complex traps.
- Multi-step tactical calculation.
- Long-term planning.
- Accurate evaluation of positional advantages and disadvantages.
- Effective anticipation of opponent responses.
- Strong exploitation of opponent inaccuracies.
- Adaptation to different positions and playing styles.
- Strong opening, middlegame, and endgame performance where applicable.
- Frequent selection of highly effective or optimal moves.
- Rare tactical and strategic mistakes.

Hard must provide a serious challenge to experienced and skilled players.

Do not artificially weaken Hard through obvious blunders merely to create a difference between Hard and Grandmaster.

## 7. Grandmaster — Elite International Competitive Strength

Grandmaster must target the playing strength, tactical precision, strategic depth, and decision-making quality associated with elite players competing at the highest international level.

Grandmaster must be the strongest available difficulty.

Do not apply any intentional strength-reduction mechanism to Grandmaster.

### 7.1. Maximum tactical capability

Maximize:

- Tactical awareness.
- Calculation accuracy.
- Recognition of complex tactical combinations.
- Recognition of forced winning sequences.
- Threat identification.
- Identification of tactical weaknesses.
- Tactical defense.
- Tactical counterattacks.
- Trap creation.
- Trap recognition.
- Trap avoidance.
- Exploitation of opponent mistakes.
- Calculation of forcing variations.

### 7.2. Maximum strategic capability

Maximize:

- Long-term strategic planning.
- Positional understanding.
- Evaluation of positional advantages and weaknesses.
- Control of important areas of the board.
- Resource coordination.
- Strategic pressure.
- Strategic flexibility.
- Adaptation to changing positions.
- Transition between offensive and defensive strategies.
- Conversion of small advantages into decisive advantages.
- Prevention of opponent counterplay.
- Recognition of long-term winning opportunities.

### 7.3. Maximum offensive capability

Grandmaster must:

- Identify the strongest available attacking opportunities.
- Execute accurate and coordinated attacks.
- Calculate the consequences of aggressive moves.
- Recognize sound tactical and strategic sacrifices.
- Maintain pressure when advantageous.
- Exploit weaknesses in the opponent's position.
- Convert winning positions efficiently.
- Prefer sound attacks over speculative attacks with insufficient compensation.

### 7.4. Maximum defensive capability

Grandmaster must:

- Recognize immediate and long-term threats.
- Anticipate complex attacks.
- Identify the strongest available defensive responses.
- Prevent dangerous tactical combinations.
- Maintain defensive stability.
- Transition from defense to counterattack when advantageous.
- Minimize unnecessary losses.
- Avoid tactical traps.
- Maximize practical winning chances and preserve drawing opportunities when defending inferior positions.

### 7.5. Maximum long-term calculation

Use the strongest practical search and evaluation capabilities supported by each selected engine.

Where supported and appropriate, maximize the effective use of:

- Deep search.
- Iterative deepening.
- Advanced search pruning.
- Transposition tables.
- Neural network evaluation.
- Monte Carlo Tree Search.
- Tactical threat search.
- Principal variation analysis.
- Endgame knowledge.
- Tablebases.
- Advanced move ordering.
- Long-term positional evaluation.

Use game-specific techniques instead of forcing the same search architecture onto all four games.

### 7.6. Optimal move selection and winning probability

Grandmaster must always prioritize the move estimated to provide the strongest objective game outcome and the highest practical probability of winning against strong opposition.

When reliable engine win-probability estimates are available, use them appropriately.

When the engine uses evaluation scores, proven outcomes, search values, or other game-specific metrics, use its strongest supported decision-making mechanism.

Do not invent win probabilities from unsupported evaluation scores.

Prioritize:

1. Proven winning outcomes.
2. Moves that maximize the expected game outcome.
3. Accurate conversion of advantageous positions.
4. Preservation of winning opportunities.
5. Minimization of unnecessary risk.
6. Strong defensive resources in difficult positions.
7. Drawing opportunities when a win is no longer realistically achievable.
8. The strongest practical resistance in objectively losing positions.

Do not sacrifice a proven win for unnecessary speculative attacks.

Do not select moves merely because they appear aggressive.

Do not select inferior moves to imitate human mistakes.

### 7.7. Error minimization

Minimize:

- Blunders.
- Tactical mistakes.
- Strategic mistakes.
- Defensive inaccuracies.
- Positional inaccuracies.
- Missed winning opportunities.
- Incorrect threat evaluations.
- Unnecessary sacrifices.
- Premature attacks.
- Avoidable losses.

The target is the lowest practically achievable error rate.

Do not introduce artificial mistakes, controlled weakening, random inferior move selection, or human-imitation settings that reduce Grandmaster's playing strength.

### 7.8. Maximum strength without unsupported claims

Use the strongest practical engine configuration within the approved hardware and deployment constraints.

Target elite international competitive strength.

Do not claim that Grandmaster is mathematically unbeatable, incapable of making mistakes, or equivalent to a world champion without sufficient reproducible evidence.

Do not invent Elo ratings, professional rankings, kyu/dan rankings, or tournament-level certifications.

If infrastructure limitations prevent the intended strength, report the exact limitations and additional resources required.

Do not silently substitute a weaker configuration while claiming that the intended strength has been achieved.

## 8. International Chess — Stockfish Optimization

Address Section 4 of `AI_DIFFICULTY_AUDIT.md`.

Use the existing Stockfish integration.

### Easy and Medium

Investigate and calibrate the existing Stockfish Skill Level configurations.

Where necessary:

- Use supported strength-limiting parameters.
- Evaluate `UCI_LimitStrength` and `UCI_Elo`.
- Use controlled candidate move selection based on evaluation differences.
- Introduce believable tactical and positional inaccuracies appropriate to the intended skill level.
- Preserve competent offensive and defensive behavior.
- Avoid meaningless random moves and excessive intentional material losses.
- Ensure Medium is meaningfully stronger than Easy.

Do not assume that the minimum supported UCI Elo represents the actual playing strength of the application.

Do not automatically weaken Easy if testing demonstrates that its existing strength already matches the approved casual-player target.

### Hard

Maintain strong Stockfish evaluation and search capabilities.

Preserve advanced tactics, positional understanding, defensive accuracy, and endgame performance.

### Grandmaster

- Use the strongest practical Stockfish configuration.
- Evaluate Stockfish Full NNUE against the existing Lite configuration.
- Use maximum supported skill settings.
- Disable intentional strength reduction.
- Do not apply weakened candidate selection.
- Optimize search resources, hash configuration, calculation accuracy, and endgame knowledge where feasible.
- Measure CPU and memory requirements before enabling heavier configurations.

Do not automatically enable resource-intensive Stockfish Full configurations on memory-constrained hosting.

Preserve all existing FIDE rules and adjudication behavior.

## 9. Xiangqi — KuihuaFish/Pikafish Optimization

Address Section 5 of `AI_DIFFICULTY_AUDIT.md`.

The existing Easy configuration uses depth 2, MultiPV, and a fixed probability of selecting the second-ranked move.

### Easy and Medium

Replace or improve the existing fixed best-move/second-best-move selection mechanism where necessary.

- Collect multiple legal candidate moves.
- Collect candidate evaluation scores.
- Use controlled evaluation-loss ranges.
- Calibrate move selection according to the intended skill level.
- Allow believable tactical and strategic inaccuracies.
- Preserve competent offensive and defensive behavior.
- Distinguish Easy from Medium through actual decision-making quality.

Do not select weaker moves solely according to their MultiPV rank.

Ensure candidate moves and evaluation scores originate from a consistent completed search iteration where possible.

Prevent stale or incomplete MultiPV results from producing incorrect candidate selection.

### Hard

Preserve advanced Xiangqi tactical and strategic capabilities.

Optimize calculation depth, positional understanding, attack coordination, defense, and counterattacks.

### Grandmaster

- Use the strongest practical NNUE engine configuration.
- Maximize tactical calculation and strategic planning.
- Maximize threat recognition and forced winning sequence calculation.
- Maximize positional evaluation and endgame accuracy.
- Disable intentional weakening and inferior candidate selection.
- Evaluate stronger compatible Pikafish-based configurations or neural networks where appropriate.

Preserve all existing WXF rules, move validation, repetition handling, perpetual check, perpetual chase, and adjudication behavior.

## 10. Gomoku — Minimax and Rapfi Optimization

Address Section 6 of `AI_DIFFICULTY_AUDIT.md`.

The existing Easy and Medium implementations share strong immediate winning-move detection and defensive threat filtering.

All four levels previously achieved 3/3 in the limited tactical evaluation.

Do not assume that this result alone proves insufficient difficulty separation.

### Easy

Preserve ordinary casual-player competence.

Easy should:

- Recognize straightforward winning opportunities.
- Recognize obvious immediate threats.
- Perform reasonable attacks and defensive moves.
- Understand common line formations.
- Occasionally overlook advanced threats.
- Occasionally fail to recognize complex double threats.
- Have limited long-term threat calculation.

Do not deliberately ignore every obvious winning or defensive move.

Calibrate heuristic weights, candidate selection, threat recognition, and tactical awareness.

### Medium

Improve:

- Double-threat recognition.
- Offensive combinations.
- Defensive coordination.
- Threat anticipation.
- Candidate evaluation.
- Medium-term planning.

### Hard

Preserve strong Rapfi NNUE capabilities where available.

Maintain advanced threat detection, defensive accuracy, tactical combinations, and strategic pressure.

### Grandmaster

Use the strongest practical Rapfi configuration.

Maximize:

- Threat-space search.
- Continuous-four calculations.
- Continuous-threat calculations.
- Forced winning sequences.
- Complex multi-directional attacks.
- Advanced defensive calculations.
- Neural network evaluation.
- Long-term threat construction.
- Counterattack recognition.
- Winning-position conversion.

Use VCF, VCT, or equivalent techniques where supported.

Evaluate supported Rapfi configuration parameters to establish a meaningful distinction between Hard and Grandmaster.

Do not assume that increasing calculation time alone proves a significant strength improvement.

Preserve the existing freestyle 15×15 Gomoku rules.

## 11. Go — KataGo Optimization

Address Section 7 of `AI_DIFFICULTY_AUDIT.md`.

Go is a high-priority difficulty balancing task.

The current Easy, Medium, and Hard configurations use the same strong neural network with different visit limits.

Reducing visits alone does not necessarily produce the intended playing strength.

### Easy and Medium

Evaluate KataGo Human SL or another suitable game-specific strength-balancing mechanism.

Where feasible:

- Use appropriate human playing-strength profiles.
- Calibrate profiles through actual gameplay evaluation.
- Use controlled move-selection behavior.
- Preserve coherent strategic decisions.
- Preserve reasonable territory development.
- Preserve basic group connection and capture awareness.
- Preserve competent offensive and defensive behavior.
- Allow believable inaccuracies in influence, territory, life-and-death evaluation, and long-term planning.

Easy must represent an ordinary casual Go player, not an absolute beginner.

Medium must represent a moderately experienced Go player.

Do not automatically assign an absolute beginner profile such as `rank_20k` without verifying that it matches the intended playing strength.

Do not claim actual kyu/dan ratings solely from Human SL profile names.

Evaluate compatibility, memory requirements, model loading time, and CPU requirements.

If Human SL is impractical within the current hosting constraints, implement and evaluate an appropriate alternative strength-balancing policy.

### Hard

Preserve strong neural network evaluation and search capabilities.

Maintain advanced:

- Territory evaluation.
- Influence evaluation.
- Group connection.
- Life-and-death calculation.
- Tactical reading.
- Ko fighting.
- Strategic sacrifice.
- Attack and defense.
- Opening and endgame understanding.

### Grandmaster

Use the strongest practical KataGo self-play neural network and search configuration.

Evaluate the existing b10c128 model and stronger compatible models where appropriate.

Maximize:

- Neural network evaluation quality.
- Effective search visits.
- Monte Carlo Tree Search quality.
- Whole-board strategic understanding.
- Territory and influence evaluation.
- Life-and-death calculation.
- Group attack and defense.
- Ko threat evaluation.
- Long-term tactical reading.
- Strategic sacrifices.
- Endgame accuracy.
- Winning probability optimization.

Do not use Human SL or other human-imitation settings if they reduce objective playing strength.

Do not intentionally select inferior moves.

Use the strongest available objective move-selection policy supported by KataGo.

### End-of-game adjudication

Preserve the existing use of the strongest available KataGo configuration for identifying dead groups during final scoring.

Final scoring must remain independent of playing difficulty.

Do not weaken scoring accuracy for Easy or Medium.

Preserve Chinese area scoring, komi, captures, superko, passing, dead-group confirmation, and all existing Go rules.

## 12. Difficulty Configuration Architecture

Where appropriate, centralize game-specific difficulty profiles.

Separate:

- Playing-strength parameters.
- Search-resource parameters.
- Move-selection policies.
- Engine selection.
- Neural network selection.
- Fallback behavior.
- Diagnostic information.

Do not apply identical weakening parameters to all four games.

Keep the verified difficulty mapping unchanged:

- 0 = Easy.
- 1 = Medium.
- 2 = Hard.
- 3 = Grandmaster.

Preserve the existing UI-to-server-to-engine difficulty flow.

## 13. Engine Configuration Initialization

Address the potential environment initialization issue documented in Section 9 of `AI_DIFFICULTY_AUDIT.md`.

The existing static ESM import sequence may evaluate engine path constants before `process.loadEnvFile()` loads `.env`.

Verify and correct the issue using an appropriate initialization strategy.

Possible approaches include:

- Loading environment configuration before importing dependent modules.
- Resolving engine paths lazily after environment initialization.
- Using an existing centralized configuration mechanism.

Verify:

- Environment variables supplied before Node.js starts.
- Environment variables supplied through `.env`.
- Custom engine paths.
- Custom model paths.
- Missing environment variables.
- Windows and Linux path handling.

Do not expose secrets or unrelated environment variables.

Keep the correction narrowly scoped.

## 14. Engine Fallback and Diagnostic Transparency

Address Section 8 of `AI_DIFFICULTY_AUDIT.md`.

Clearly distinguish:

- Requested difficulty.
- Actual engine.
- Actual neural network.
- Active difficulty configuration.
- Whether fallback behavior is active.
- Reason for fallback.
- Whether the intended strength can still be achieved.

Do not silently substitute an unexpectedly stronger or weaker AI.

Do not silently replace Grandmaster with an inferior fallback while representing it as fully capable Grandmaster difficulty.

If the required Grandmaster engine is unavailable, preserve or implement appropriate unavailability handling.

Preserve match integrity and existing error handling.

Add concise diagnostic logging without exposing sensitive data or flooding production logs.

## 15. Time Control and Difficulty Independence

Preserve existing optional match countdown timers and elapsed match timers.

Ensure difficulty balancing remains meaningful independently of artificial response delays.

Where practical, preserve the intended move-selection behavior when remaining match time reduces calculation budgets.

Do not allow AI to exceed its authorized match time.

Grandmaster must manage available calculation time intelligently.

Do not introduce unnecessary delays to create the appearance of deeper thinking.

## 16. Performance and Resource Requirements

AI improvements must not unnecessarily degrade:

- An Lac Temple performance.
- Six independent board game tables.
- Character movement and animation.
- Other players.
- Spectator mode.
- Chat.
- Cinema environments.
- Server responsiveness.
- Mobile performance.

Preserve asynchronous engine execution and worker/process isolation.

Preserve the existing limit of two concurrent AI calculation tasks unless measured evidence supports a better configuration.

Evaluate:

- CPU utilization.
- Total memory consumption, including child processes.
- Engine initialization time.
- Neural network loading time.
- Move calculation time.
- Queue waiting time.
- Event-loop responsiveness.
- Concurrent matches.
- Worker and process cleanup.
- Resource consumption after matches end.

Use stronger configurations only when their benefits justify resource requirements.

Avoid unnecessary CPU and RAM increases for Easy and Medium.

Prioritize the strongest practical Grandmaster configurations within approved infrastructure limits.

If elite-level strength requires additional hosting resources, report the requirements and estimated impact.

Do not purchase resources, upgrade hosting, or enable significantly heavier production configurations without explicit approval.

## 17. AI Strength Evaluation

Different configuration values alone are insufficient evidence of meaningful difficulty separation.

Evaluate actual playing behavior.

### 17.1. Tactical evaluation

Use game-specific test positions covering:

- Immediate winning opportunities.
- Immediate defensive threats.
- Basic, intermediate, and advanced tactics.
- Complex combinations.
- Forced winning sequences.
- Trap recognition.
- Counterattacks.
- Defensive accuracy.
- Endgame situations where applicable.

Use varied positions.

Do not rely exclusively on simple positions where every difficulty naturally selects the same correct move.

### 17.2. Strategic evaluation

Evaluate:

- Opening decisions.
- Positional understanding.
- Long-term planning.
- Offensive coordination.
- Defensive coordination.
- Adaptation to changing positions.
- Risk management.
- Conversion of advantages.
- Resistance in inferior positions.

### 17.3. Move-quality evaluation

Where supported, compare selected moves against a stronger reference engine or independently established correct solutions.

Measure appropriate indicators such as:

- Evaluation loss.
- Tactical accuracy.
- Strategic accuracy.
- Blunder frequency.
- Missed winning opportunities.
- Defensive mistakes.
- Move consistency.
- Estimated winning probability loss.

Do not treat incompatible metrics from different games as directly equivalent.

### 17.4. Adjacent difficulty matches

Perform reproducible evaluations between:

- Easy versus Medium.
- Medium versus Hard.
- Hard versus Grandmaster.

Where appropriate, evaluate Easy versus Grandmaster.

Alternate sides and starting positions to reduce first-player advantage.

Use multiple representative opening and middlegame positions.

Record wins, draws, losses, incomplete games, and engine failures separately.

Do not count unfinished games as completed victories.

Use controlled randomness and reproducible seeds where supported.

Use staged testing:

1. Lightweight diagnostic tests.
2. Targeted tactical and strategic tests.
3. Limited complete matches.
4. Expanded evaluation only where necessary.

Do not run unnecessarily large tournaments that consume excessive resources.

If the sample is insufficient, report uncertainty rather than inventing conclusions.

### 17.5. Grandmaster validation

Evaluate whether Grandmaster demonstrates the strongest actual performance across all four games.

Where feasible, compare Grandmaster against:

- Strong reference engine configurations.
- Recognized tactical and strategic benchmarks.
- Calibrated opponents.
- Existing professional-level engine benchmarks.

Distinguish underlying engine strength from the strength achieved by the application's actual configuration and hardware.

Do not claim international elite strength solely because a famous engine is integrated.

## 18. Mandatory Acceptance Criteria

Verify the following:

1. Easy represents a competent ordinary casual player.
2. Medium represents a moderately experienced player.
3. Hard represents a highly experienced and skilled player.
4. Grandmaster targets elite international competitive strength.
5. Easy is not artificially incompetent.
6. Medium is meaningfully stronger than Easy.
7. Hard is meaningfully stronger than Medium.
8. Grandmaster uses the strongest practical available configuration.
9. Grandmaster does not intentionally make mistakes.
10. Grandmaster prioritizes the strongest objective outcome and highest practical winning probability.
11. Grandmaster maximizes offensive, defensive, tactical, strategic, and long-term calculation capabilities.
12. All AI-generated moves remain legal.
13. All four games retain their existing rules.
14. Difficulty differences are supported by actual evaluation evidence.
15. Engine fallback behavior is transparent.
16. Engine configuration initialization works correctly.
17. Existing board game features remain functional.
18. Resource consumption remains within acceptable limits.
19. No unsupported Elo or professional ranking claims are made.
20. No production deployment or hosting upgrade occurs without approval.

If an acceptance criterion cannot be verified, identify it explicitly rather than marking it as passed.

## 19. Mandatory Preservation Requirements

Preserve all existing completed functionality:

- Six stone board game tables in An Lac Temple.
- Existing table positions and environmental geometry.
- Existing 2D board game interfaces.
- Reference-image-based UI design.
- Player seating and NPC behavior.
- Spectator mode.
- Human-versus-human matches.
- Human-versus-AI matches.
- Chat invitations.
- Teleportation to board game tables.
- Match countdown timers.
- Elapsed match timers.
- Private AI hints.
- Resignation.
- Match results.
- Rematches.
- Reconnection handling.
- Independent table sessions.
- Server-authoritative move validation.
- Authentication and security controls.
- Existing FIDE and WXF adjudication.
- Existing Gomoku and Go rules.
- Mobile and desktop compatibility.
- Existing temple, plaza, cinema, and other application features.

Do not redesign unrelated interfaces.

Do not modify unrelated environmental objects.

Do not perform unrelated bug fixes or refactoring.

## 20. Implementation Order

### Phase 1 — Preparation

- Verify Git status and the development branch.
- Save this complete specification.
- Review the existing AI audit.
- Reuse Graphify analysis.
- Identify relevant AI modules.
- Establish the approved difficulty targets.
- Record the implementation plan and checkpoint.

### Phase 2 — Shared Configuration Improvements

- Improve difficulty configuration organization where necessary.
- Correct environment initialization.
- Improve fallback transparency.
- Preserve difficulty mapping.

### Phase 3 — Go

- Evaluate Human SL or alternative strength policies.
- Calibrate Easy and Medium.
- Preserve strong Hard behavior.
- Optimize Grandmaster.

### Phase 4 — Xiangqi

- Improve candidate selection.
- Calibrate evaluation-loss policies.
- Improve MultiPV consistency.
- Optimize Hard and Grandmaster.

### Phase 5 — International Chess

- Calibrate Stockfish strength settings.
- Improve Easy and Medium where necessary.
- Preserve strong Hard behavior.
- Evaluate and optimize Grandmaster.

### Phase 6 — Gomoku

- Calibrate tactical awareness and heuristic behavior.
- Improve Easy and Medium differentiation.
- Optimize Rapfi configurations for Hard and Grandmaster.

### Phase 7 — Evaluation and Calibration

- Run targeted tactical and strategic evaluations.
- Perform adjacent difficulty comparisons.
- Adjust configurations based on evidence.
- Verify the intended strength hierarchy.

### Phase 8 — Integration and Performance

- Verify all 16 game/difficulty combinations.
- Verify engine availability and fallback scenarios.
- Verify time-control behavior.
- Verify six independent board game sessions.
- Measure CPU and memory usage.
- Run relevant regression tests.
- Verify cleanup and cancellation.

### Phase 9 — Final Documentation

- Record completed changes.
- Record evaluation results.
- Record remaining limitations.
- Update progress documentation.
- Produce the final implementation report.
- Verify Goal completion criteria.

## 21. Token and Context Efficiency

Avoid unnecessary token consumption.

Use `AI_DIFFICULTY_AUDIT.md` as the primary diagnostic reference.

Do not repeatedly read the complete original board game specification.

Read other documents only when required.

Reuse:

- Existing Graphify analysis.
- Existing engine integrations.
- Existing evaluation scripts.
- Existing test fixtures.
- Existing benchmark positions.
- Existing evaluation logs.
- Existing architecture.
- Existing completed functionality.

Do not repeat successful tests unnecessarily unless the affected implementation has changed.

Use targeted tests during implementation phases.

Run broader regression tests at appropriate integration milestones.

Do not sacrifice correctness, playing strength, security, or required testing merely to reduce token consumption.

## 22. Persistent Progress and Checkpoint Protocol

Update `BOARD_GAMES_PROGRESS.md` frequently.

Save progress after every meaningful implementation milestone, not only after completing an entire phase.

Record:

- Current Goal status.
- Current implementation phase.
- Completed requirements.
- Partially completed requirements.
- Modified files.
- Difficulty configuration changes.
- Important technical decisions.
- Test commands and results.
- Remaining tasks.
- Known limitations.
- Current Git checkpoint.
- Exact next implementation step.

Create safe Git checkpoints after meaningful milestones.

Do not include secrets, credentials, unrelated user changes, or unnecessary generated artifacts in checkpoints.

Preserve partially completed work safely.

Do not wait until the usage limit is nearly exhausted before saving progress.

Maintain sufficient persistent information to recover the task even if the conversation context is compacted or lost.

## 23. Unattended Execution

I will be away from my computer while this task is running.

Continue working independently within the approved scope.

Do not wait for additional confirmation between ordinary implementation phases.

Automatically proceed from one completed phase to the next whenever execution is available and supported.

Use the active Goal to maintain continuity across execution turns.

If a genuine blocker requires my approval:

- Record the blocker.
- Explain why approval is required.
- Preserve the current implementation state.
- Continue independent, unaffected work where possible.
- Stop only when further meaningful progress requires my decision.

Do not bypass permission requirements or security restrictions.

Do not perform destructive operations.

## 24. Usage Limit and Context Recovery

If a usage limit, context limit, application interruption, or execution interruption occurs, preserve all completed and partially completed work.

Whenever execution becomes available again and automatic continuation is supported:

1. Resume the existing Goal.
2. Read `AI_DIFFICULTY_REBALANCE_SPEC.md` as necessary.
3. Read the latest `BOARD_GAMES_PROGRESS.md`.
4. Verify Git status and the latest checkpoint.
5. Identify the exact interrupted implementation step.
6. Verify partially completed work.
7. Continue the remaining requirements.
8. Update progress documentation.

Do not restart the task from the beginning.

Do not repeat completed implementation phases.

Do not unnecessarily reread the entire codebase.

Do not repeat previously successful evaluations unless required by subsequent changes.

If the progress file is incomplete or outdated, recover the actual implementation state from Git history, source changes, test results, and existing documentation.

Do not assume that a usage reset guarantees automatic execution. Preserve sufficient state for manual Goal resumption if automatic continuation is unavailable.

Do not attempt to bypass usage limits.

Do not purchase additional credits or change account settings.

## 25. Final Report

Create a comprehensive Vietnamese report named:

`AI_DIFFICULTY_REBALANCE_REPORT.md`

Include:

1. Executive summary.
2. Original problems identified by the audit.
3. Implemented corrections.
4. Before-and-after difficulty configurations for every game.
5. Actual engine used by every difficulty.
6. Actual neural network used by every applicable difficulty.
7. Search parameters.
8. Move-selection policies.
9. Strength-limiting mechanisms.
10. Expected playing behavior of every difficulty.
11. Tactical evaluation results.
12. Strategic evaluation results.
13. Move-quality evaluation results.
14. Adjacent difficulty match results.
15. Grandmaster optimization results.
16. Evidence supporting the strength hierarchy.
17. Whether Easy matches the intended casual-player level.
18. Whether Medium matches the intended moderately experienced level.
19. Whether Hard matches the intended highly experienced level.
20. Whether Grandmaster approaches elite international competitive strength.
21. Remaining differences between intended and verified strength.
22. CPU and memory measurements.
23. Engine fallback behavior.
24. Environment initialization corrections.
25. Regression test results.
26. Modified source files.
27. Important technical decisions.
28. Remaining technical limitations.
29. Additional infrastructure requirements, if any.
30. Recommendations for further improvement.
31. Final acceptance-criteria checklist.
32. Final Git checkpoint and development status.

Clearly distinguish:

- Confirmed results.
- Measured results.
- Expected behavior.
- Unverified assumptions.
- Remaining limitations.

Do not claim that a difficulty target has been achieved without supporting evidence.

## 26. Mandatory Goal Completion and Stop Conditions

The Goal must not be considered complete merely because source code has been modified.

Before marking the Goal as completed:

- Verify all approved requirements.
- Complete all technically feasible implementation tasks.
- Complete the necessary tests and calibration.
- Verify the acceptance criteria.
- Record any unresolved or unverified requirements accurately.
- Produce `AI_DIFFICULTY_REBALANCE_REPORT.md`.
- Update `BOARD_GAMES_PROGRESS.md`.
- Save a safe final development checkpoint.

Once all required work is implemented, tested, verified, and documented, mark the Goal as completed and stop execution immediately.

Do not continue consuming tokens simply because additional usage budget remains available.

Do not perform unnecessary optimization, additional evaluations, repeated testing, unrelated improvements, or speculative development after the acceptance criteria have been satisfied.

If a genuine technical blocker prevents further meaningful progress:

- Document the exact blocker.
- Document attempted solutions.
- Identify affected requirements.
- Explain the remaining gap.
- Identify required resources or user decisions.
- Preserve all progress.
- Mark the task as blocked or partially completed rather than falsely claiming full success.
- Stop instead of entering an endless optimization loop.

The Goal must terminate when its approved completion criteria are satisfied or when further meaningful progress is genuinely blocked.

## 27. Final Development Restrictions

Do not merge the development branch into the production branch.

Do not push changes or deploy to Render without my explicit approval.

Do not upgrade hosting resources without my explicit approval.

Do not purchase additional credits.

Do not introduce unrelated features.

Do not modify unrelated environmental objects.

Do not restart the entire board game development process.

Do not bypass account limits, permission requirements, or security restrictions.

I have approved the actual implementation of the AI difficulty balancing improvements described in this specification.

Proceed with implementation, testing, calibration, and documentation.

Continue independently through the approved phases whenever execution is available.

Preserve progress continuously.

Resume from the latest verified checkpoint after an interruption whenever supported.

Stop immediately when the Goal completion criteria are satisfied.

Begin now.