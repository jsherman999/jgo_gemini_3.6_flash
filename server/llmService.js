// LLM Service supporting OpenAI, Anthropic, Gemini, OpenRouter, Ollama, and Heuristic Fallback

export async function generateMoveExplanation({
  vendor = 'heuristic',
  apiKey = '',
  boardSize = 19,
  moveColor = 'B',
  suggestedMove = 'D4',
  topMoves = [],
  playAhead = [],
  capturedStones = { B: 0, W: 0 },
  moveNumber = 1,
  userQuestion = ''
}) {
  const promptContext = `
You are an expert Go (Weiqi / Baduk) teacher and 9-dan master explaining a move to a student.

Game State:
- Board Size: ${boardSize}x${boardSize}
- Move #${moveNumber}: ${moveColor} to play
- Suggested Best Move: ${suggestedMove}
- Alternate Top Candidates: ${topMoves.map(m => `${m.vertex} (val ${m.score})`).join(', ')}
- Play-Ahead Variation: ${playAhead.map(p => `${p.step}. ${p.color} ${p.vertex}`).join(' -> ')}
- Captured Stones: Black ${capturedStones.B}, White ${capturedStones.W}
${userQuestion ? `- Student Question: "${userQuestion}"` : ''}

Task:
Provide a concise, encouraging, and highly instructional explanation in natural English covering:
1. **Strategic Purpose**: Why playing ${suggestedMove} is strong (e.g., securing corners, expanding influence, attacking/defending a group, gaining sente).
2. **Tactical Reading & Continuation**: Briefly explain the play-ahead sequence (${playAhead.slice(0, 4).map(p => `${p.color} ${p.vertex}`).join(' -> ')}).
3. **Key Concept**: Name a Go proverb or concept relevant here (e.g., "Urgent moves before big moves", "Corner, side, center", "Maintain liberty balance").

Format response as clean JSON:
{
  "title": "Short punchy summary title",
  "explanation": "2-3 paragraphs of clear natural English advice",
  "keyConcept": "Name of Go Proverb or Rule",
  "proverb": "One line proverb explanation",
  "tacticalNotes": ["Note on continuation 1", "Note on continuation 2"]
}
`;

  // Try external LLM vendor if API key provided or if vendor is ollama
  if (vendor && vendor !== 'heuristic') {
    try {
      if (vendor === 'openai' && apiKey) {
        return await callOpenAI(apiKey, promptContext);
      } else if (vendor === 'anthropic' && apiKey) {
        return await callAnthropic(apiKey, promptContext);
      } else if (vendor === 'gemini' && apiKey) {
        return await callGemini(apiKey, promptContext);
      } else if (vendor === 'openrouter' && apiKey) {
        return await callOpenRouter(apiKey, promptContext);
      } else if (vendor === 'ollama') {
        return await callOllama(promptContext);
      }
    } catch (err) {
      console.warn(`[LLM] API Call failed for ${vendor}, falling back to Heuristic:`, err.message);
    }
  }

  // Fallback Heuristic Generator
  return generateHeuristicExplanation({
    boardSize,
    moveColor,
    suggestedMove,
    topMoves,
    playAhead,
    moveNumber
  });
}

async function callOpenAI(apiKey, prompt) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'system', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.5
    })
  });
  if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
  const data = await res.json();
  return JSON.parse(data.choices[0].message.content);
}

async function callAnthropic(apiKey, prompt) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-3-5-haiku-20241022',
      max_tokens: 800,
      messages: [{ role: 'user', content: prompt + "\nOutput strictly valid JSON matching the format." }]
    })
  });
  if (!res.ok) throw new Error(`Anthropic HTTP ${res.status}`);
  const data = await res.json();
  const rawText = data.content[0].text;
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  return JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
}

async function callGemini(apiKey, prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt + "\nReturn JSON only." }] }]
    })
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = await res.json();
  const rawText = data.candidates[0].content.parts[0].text;
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  return JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
}

async function callOpenRouter(apiKey, prompt) {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'openai/gpt-4o-mini',
      messages: [{ role: 'user', content: prompt + "\nOutput strict JSON." }]
    })
  });
  if (!res.ok) throw new Error(`OpenRouter HTTP ${res.status}`);
  const data = await res.json();
  const rawText = data.choices[0].message.content;
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  return JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
}

async function callOllama(prompt) {
  const res = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'llama3',
      prompt: prompt + "\nReturn strictly JSON format.",
      stream: false
    })
  });
  if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
  const data = await res.json();
  const jsonMatch = data.response.match(/\{[\s\S]*\}/);
  return JSON.parse(jsonMatch ? jsonMatch[0] : data.response);
}

function generateHeuristicExplanation({ boardSize, moveColor, suggestedMove, topMoves, playAhead, moveNumber }) {
  const isEarly = moveNumber <= Math.min(16, boardSize);
  const colorName = moveColor === 'B' ? 'Black' : 'White';
  const oppColorName = moveColor === 'B' ? 'White' : 'Black';

  let title = `${suggestedMove}: Vital Strategic Intersection`;
  let concept = "Corner, Side, Center";
  let proverb = "Corners are gold, sides are silver, center is grass.";
  let paragraphs = [];

  if (isEarly) {
    title = `${suggestedMove}: Opening Stance & Territory Base`;
    concept = "Corner Opening Strategy";
    proverb = "Play urgent moves before big moves.";
    paragraphs.push(
      `Playing at **${suggestedMove}** establishes an efficient foothold during the opening phase (Fuseki). In Go, securing corner and side territory requires far fewer stones than creating enclosure in the center.`,
      `By placing ${colorName}'s stone at **${suggestedMove}**, you balance local safety with global speed, staking out potential influence while forcing ${oppColorName} to react or concede key expansion directions.`
    );
  } else {
    concept = "Maintain Liberty & Tactical Pressure";
    proverb = "Drive opponent's stones toward your strength.";
    paragraphs.push(
      `Playing at **${suggestedMove}** applies targeted pressure while keeping ${colorName}'s group well-connected and rich in liberties. It strikes at the border of control between both armies.`,
      `In the upcoming exchange, this move prevents ${oppColorName} from executing a favorable hane or extension, maintaining sente (initiative) so you can direct the flow of battle.`
    );
  }

  const tacticalNotes = playAhead.slice(0, 4).map(p => 
    `Move ${p.step}: ${p.color === 'B' ? 'Black' : 'White'} plays ${p.vertex} to ${p.step % 2 === 1 ? 'extend pressure' : 'defend stability'}.`
  );

  return {
    title,
    explanation: paragraphs.join('\n\n'),
    keyConcept: concept,
    proverb,
    tacticalNotes
  };
}
