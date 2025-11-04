// sudoku-solver script: no spinners, arrow navigation, solve + clear + sample
const GRID = document.getElementById('sudoku-grid');
const MSG = document.getElementById('msg');

// create 9x9 inputs (type=text, maxlength=1)
for(let i=0;i<81;i++){
  const inp = document.createElement('input');
  inp.type = 'text';
  inp.maxLength = 1;
  inp.inputMode = 'numeric';
  inp.autocomplete = 'off';
  inp.dataset.index = i;
  // allow only digits 1-9; allow navigation keys
  inp.addEventListener('keydown', (e) => {
    const key = e.key;
    const idx = Number(inp.dataset.index);
    // Arrow navigation keys
    if(key === 'ArrowUp'){ focusCell(idx - 9); e.preventDefault(); return; }
    if(key === 'ArrowDown'){ focusCell(idx + 9); e.preventDefault(); return; }
    if(key === 'ArrowLeft'){ focusCell(idx - 1); e.preventDefault(); return; }
    if(key === 'ArrowRight'){ focusCell(idx + 1); e.preventDefault(); return; }

    // Allow Backspace / Delete
    if(key === 'Backspace' || key === 'Delete'){ inp.value = ''; return; }
    // Allow Tab, Enter
    if(key === 'Tab' || key === 'Enter') return;

    // Allow only digits 1-9
    if(!/^[1-9]$/.test(key)){
      e.preventDefault();
    } else {
      // replace current value with pressed number (so no extra keystrokes)
      inp.value = '';
      // We'll let the input event set the new digit
    }
  });

  // sanitize on input (paste or mobile input)
  inp.addEventListener('input', () => {
    inp.value = (inp.value || '').replace(/[^1-9]/g,'').slice(0,1);
  });

  GRID.appendChild(inp);
}

const cells = Array.from(document.querySelectorAll('#sudoku-grid input'));

function focusCell(idx){
  if(idx < 0 || idx >= 81) return;
  cells[idx].focus();
}

// Buttons
document.getElementById('solve-btn').addEventListener('click', onSolve);
document.getElementById('clear-btn').addEventListener('click', onClear);
document.getElementById('load-sample').addEventListener('click', loadSample);

function readBoard(){
  const board = [];
  for(let r=0;r<9;r++){
    board.push([]);
    for(let c=0;c<9;c++){
      const v = cells[r*9+c].value;
      board[r].push(v ? parseInt(v,10) : 0);
    }
  }
  return board;
}

function writeBoard(board){
  for(let r=0;r<9;r++){
    for(let c=0;c<9;c++){
      const idx = r*9+c;
      cells[idx].value = board[r][c] || '';
    }
  }
}

function onClear(){
  cells.forEach(ci => { ci.value = ''; ci.style.background = ''; });
  MSG.textContent = 'Grid cleared.';
}

function loadSample(){
  const sample = [
    [5,3,0,0,7,0,0,0,0],
    [6,0,0,1,9,5,0,0,0],
    [0,9,8,0,0,0,0,6,0],
    [8,0,0,0,6,0,0,0,3],
    [4,0,0,8,0,3,0,0,1],
    [7,0,0,0,2,0,0,0,6],
    [0,6,0,0,0,0,2,8,0],
    [0,0,0,4,1,9,0,0,5],
    [0,0,0,0,8,0,0,7,9]
  ];
  writeBoard(sample);
  MSG.textContent = 'Sample puzzle loaded.';
}

// Validation helper: ensure current board has no immediate conflicts
function validateBoard(board){
  for(let r=0;r<9;r++){
    for(let c=0;c<9;c++){
      const v = board[r][c];
      if(v === 0) continue;
      board[r][c] = 0;
      if(!isSafe(board, r, c, v)){
        board[r][c] = v;
        return { ok:false, row:r, col:c };
      }
      board[r][c] = v;
    }
  }
  return { ok:true };
}

// Backtracking solver
function solve(board){
  const empty = findEmpty(board);
  if(!empty) return true;
  const [r,c] = empty;
  for(let num=1; num<=9; num++){
    if(isSafe(board, r, c, num)){
      board[r][c] = num;
      if(solve(board)) return true;
      board[r][c] = 0;
    }
  }
  return false;
}

function findEmpty(board){
  for(let r=0;r<9;r++){
    for(let c=0;c<9;c++){
      if(board[r][c] === 0) return [r,c];
    }
  }
  return null;
}

function isSafe(board, row, col, num){
  for(let i=0;i<9;i++){
    if(board[row][i] === num) return false;
    if(board[i][col] === num) return false;
  }
  const sr = Math.floor(row/3)*3;
  const sc = Math.floor(col/3)*3;
  for(let r=sr;r<sr+3;r++){
    for(let c=sc;c<sc+3;c++){
      if(board[r][c] === num) return false;
    }
  }
  return true;
}

// Solve handler with simple animation (fills solved values)
function onSolve(){
  const original = readBoard();
  const valid = validateBoard(original);
  if(!valid.ok){
    MSG.textContent = `Conflict at row ${valid.row+1}, col ${valid.col+1}. Fix and try again.`;
    // highlight conflict cell briefly
    const idx = valid.row*9 + valid.col;
    cells[idx].style.background = 'rgba(255,80,80,0.18)';
    setTimeout(()=> cells[idx].style.background = '', 900);
    return;
  }

  const board = original.map(r => r.slice());
  const start = performance.now();
  const solved = solve(board);
  const took = performance.now() - start;

  if(!solved){
    MSG.textContent = 'No solution exists for this puzzle.';
    return;
  }

  // animate filling only the blanks
  const fillOrder = [];
  for(let r=0;r<9;r++){
    for(let c=0;c<9;c++){
      if(original[r][c] === 0) fillOrder.push({ r, c, val: board[r][c] });
    }
  }

  if(fillOrder.length === 0){
    MSG.textContent = `Already complete — validated in ${took.toFixed(2)} ms.`;
    return;
  }

  MSG.textContent = 'Solving...';
  let i = 0;
  const stepMs = Math.max(0, 30 - Math.floor(fillOrder.length / 5)); // faster for many cells
  const timer = setInterval(() => {
    if(i >= fillOrder.length){
      clearInterval(timer);
      MSG.textContent = `Solved in ${took.toFixed(2)} ms`;
      return;
    }
    const item = fillOrder[i];
    const idx = item.r*9 + item.c;
    cells[idx].value = item.val;
    // flash cell
    cells[idx].style.background = 'rgba(0,180,216,0.18)';
    setTimeout(()=> cells[idx].style.background = '', 220);
    i++;
  }, stepMs);
}
