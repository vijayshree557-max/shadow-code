// Tile Legend:
// '#' = Wall
// '.' = Floor
// 'S' = Start
// 'E' = Exit Core
// 'P' = Pressure Plate (Level 1: Echo)
// 'C' = Shadow Cloak tile (Level 2: Lasers - hides you from laser sensors)
// 'H' = Horizontal Laser Emitter (fires across row on even/odd turns)
// 'V' = Vertical Laser Emitter (fires down column on even/odd turns)
// 'T' = Phase Switch (Level 3: toggles Phase Walls A and B)
// 'A' = Phase Wall A (solid when phase === 0)
// 'B' = Phase Wall B (solid when phase === 1)

window.SHADOW_LEVELS = [
  {
    id: 1,
    title: "Level 1: The Echo Chamber",
    description:
      "Beginner Tip: Use Arrow Keys or WASD to move. Your purple Shadow Echo follows 2 steps behind—stand on one yellow plate while your Echo steps on the other, then match 'Echo' below!",
    mechanic: "echo",
    echoDelay: 2,
    grid: [
      "########",
      "#S.....#",
      "#.##.#.#",
      "#P.P...#",
      "#.##.#.#",
      "#......#",
      "#.....E#",
      "########"
    ]
  },
  {
    id: 2,
    title: "Level 2: Laser Grid",
    description:
      "Lasers pulse every 2nd move. Use dark Shadow Cloak tiles to hide, or step on the gold Override Switch to shut down all lasers!",
    mechanic: "lasers",
    laserPeriod: 2,
    grid: [
      "########",
      "#S.C..V#",
      "#.##.#.#",
      "#H.C.K.#",
      "#.##.#.#",
      "#..C..H#",
      "#..#..E#",
      "########"
    ]
  },
  {
    id: 3,
    title: "Level 3: Phase Shift",
    description:
      "Step on orange Phase Switches to swap Violet (A) and Cyan (B) barriers, match 'Phase' below, and reach the Exit Core!",
    mechanic: "phase",
    grid: [
      "########",
      "#S.B.T.#",
      "#.#B#A##",
      "#..T.A.#",
      "##A#B#.#",
      "#.T.B..#",
      "#..#A.E#",
      "########"
    ]
  }
];
