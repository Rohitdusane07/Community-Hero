import type { IssueCategory } from './types';

export interface AIAnalysisResult {
  category: IssueCategory;
  severity: number;
  confidence: number;
  tags: string[];
}

const CATEGORY_KEYWORDS: Record<IssueCategory, string[]> = {
  pothole: ['pothole', 'road', 'crack', 'asphalt', 'pavement', 'street surface', 'hole'],
  garbage: ['garbage', 'trash', 'waste', 'dump', 'litter', 'rubbish', 'debris', 'landfill'],
  water_leakage: ['water', 'leak', 'pipe', 'flood', 'drainage', 'puddle', 'sewage', 'burst'],
  damaged_streetlight: ['streetlight', 'lamp', 'light', 'pole', 'street light', 'lamppost', 'illumination'],
};

const CATEGORY_TAGS: Record<IssueCategory, string[]> = {
  pothole: ['Road Damage', 'Infrastructure', 'Vehicle Hazard'],
  garbage: ['Sanitation', 'Health Risk', 'Odor'],
  water_leakage: ['Utility', 'Water Supply', 'Structural Risk'],
  damaged_streetlight: ['Lighting', 'Safety Hazard', 'Night Visibility'],
};

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash);
}

// Simulates AI image analysis — uses the filename + a hash to produce deterministic,
// realistic-looking results with staged confidence. In production this would call a
// vision model endpoint.
export async function analyzeIssueImage(file: File): Promise<AIAnalysisResult> {
  // Simulate processing time for realistic UX
  await new Promise((resolve) => setTimeout(resolve, 1400 + Math.random() * 600));

  const name = file.name.toLowerCase();
  const hash = hashString(file.name + file.size);

  let bestCategory: IssueCategory = 'pothole';
  let bestScore = 0;

  (Object.keys(CATEGORY_KEYWORDS) as IssueCategory[]).forEach((cat) => {
    const keywords = CATEGORY_KEYWORDS[cat];
    let score = 0;
    keywords.forEach((kw) => {
      if (name.includes(kw)) score += 2;
    });
    score += (hash % 3); // deterministic random tiebreaker
    if (score > bestScore) {
      bestScore = score;
      bestCategory = cat;
    }
  });

  const confidence = Math.min(0.97, 0.78 + (hash % 20) / 100);
  const severity = 3 + (hash % 7) + Math.floor(Math.random() * 2);
  const severityScore = Math.min(10, Math.max(1, severity));

  return {
    category: bestCategory,
    severity: severityScore,
    confidence: Math.round(confidence * 100) / 100,
    tags: CATEGORY_TAGS[bestCategory],
  };
}
