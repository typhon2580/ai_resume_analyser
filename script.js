const SKILL_DATABASE = [
  "python",
  "java",
  "javascript",
  "typescript",
  "html",
  "css",
  "react",
  "node.js",
  "node",
  "express",
  "flask",
  "django",
  "sql",
  "mysql",
  "postgresql",
  "mongodb",
  "firebase",
  "git",
  "github",
  "rest api",
  "api",
  "bootstrap",
  "tailwind",
  "aws",
  "azure",
  "docker",
  "kubernetes",
  "linux",
  "c++",
  "c#",
  "r",
  "machine learning",
  "data analysis",
  "figma",
  "ui/ux",
  "problem solving",
  "communication",
  "teamwork"
];

const resumeInput = document.getElementById("resumeInput");
const browseBtn = document.getElementById("browseBtn");
const dropZone = document.getElementById("dropZone");
const fileInfo = document.getElementById("fileInfo");
const analyzeBtn = document.getElementById("analyzeBtn");
const loadingCard = document.getElementById("loadingCard");
const resultsWrapper = document.getElementById("resultsWrapper");
const emptyState = document.getElementById("emptyState");
const jobDescriptionInput = document.getElementById("jobDescription");
const clearResultsBtn = document.getElementById("clearResultsBtn");

const scoreValue = document.getElementById("scoreValue");
const matchValue = document.getElementById("matchValue");
const scoreBar = document.getElementById("scoreBar");
const matchBar = document.getElementById("matchBar");
const scoreMessage = document.getElementById("scoreMessage");
const matchMessage = document.getElementById("matchMessage");
const foundSkillsContainer = document.getElementById("foundSkills");
const missingSkillsContainer = document.getElementById("missingSkills");
const suggestionsList = document.getElementById("suggestionsList");
const insightsBox = document.getElementById("insightsBox");

let selectedFile = null;

if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

browseBtn.addEventListener("click", () => {
  resumeInput.click();
});

resumeInput.addEventListener("change", (event) => {
  const file = event.target.files[0];
  handleSelectedFile(file);
});

dropZone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragover");
});

dropZone.addEventListener("drop", (event) => {
  event.preventDefault();
  dropZone.classList.remove("dragover");

  const file = event.dataTransfer.files[0];
  handleSelectedFile(file);
});

analyzeBtn.addEventListener("click", async () => {
  if (!selectedFile) {
    alert("Please upload a resume file first.");
    return;
  }

  try {
    showLoading(true);
    analyzeBtn.disabled = true;
    analyzeBtn.textContent = "Analyzing...";

    const resumeText = await extractTextFromFile(selectedFile);

    if (!resumeText || resumeText.trim().length < 20) {
      throw new Error(
        "Could not extract enough text from this file. The PDF may be image-based, scanned, or protected."
      );
    }

    const jobDescription = jobDescriptionInput.value.trim();
    const analysisResult = analyzeResume(resumeText, jobDescription);

    renderResults(analysisResult);
    saveResultsToLocalStorage(analysisResult);

    setTimeout(() => {
      document.getElementById("results").scrollIntoView({ behavior: "smooth" });
    }, 250);
  } catch (error) {
    console.error("Analysis error:", error);
    alert(`Something went wrong while analyzing the resume.\n\nReason: ${error.message}`);
  } finally {
    showLoading(false);
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "Analyze Resume";
  }
});

clearResultsBtn.addEventListener("click", () => {
  localStorage.removeItem("resumeAnalyzerResults");
  resultsWrapper.classList.add("hidden");
  emptyState.classList.remove("hidden");
  resetBars();
  alert("Saved results cleared.");
});

function handleSelectedFile(file) {
  if (!file) return;

  const isTxt = file.name.toLowerCase().endsWith(".txt");
  const isPdf = file.name.toLowerCase().endsWith(".pdf");

  if (!isTxt && !isPdf) {
    alert("Please upload a PDF or TXT file only.");
    return;
  }

  selectedFile = file;

  fileInfo.classList.remove("hidden");
  fileInfo.innerHTML = `
    <strong>Selected file:</strong> ${file.name}<br>
    <strong>Type:</strong> ${isPdf ? "PDF" : "Text File"}<br>
    <strong>Size:</strong> ${(file.size / 1024).toFixed(2)} KB
  `;
}

async function extractTextFromFile(file) {
  const fileName = file.name.toLowerCase();

  if (fileName.endsWith(".txt")) {
    return await file.text();
  }

  if (fileName.endsWith(".pdf")) {
    return await extractTextFromPDF(file);
  }

  throw new Error("Unsupported file format.");
}

async function extractTextFromPDF(file) {
  if (!window.pdfjsLib) {
    throw new Error("PDF library failed to load.");
  }

  const arrayBuffer = await file.arrayBuffer();

  let pdf;
  try {
    pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  } catch (error) {
    throw new Error("Failed to open PDF file.");
  }

  let fullText = "";

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    try {
      const page = await pdf.getPage(pageNumber);
      const textContent = await page.getTextContent();

      const pageText = textContent.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");

      fullText += " " + pageText;
    } catch (error) {
      console.warn(`Could not read page ${pageNumber}:`, error);
    }
  }

  return fullText.trim();
}

function analyzeResume(resumeText, jobDescription) {
  const normalizedResume = normalizeText(resumeText);
  const normalizedJD = normalizeText(jobDescription);

  const foundSkills = detectSkills(normalizedResume);
  const jdSkills = jobDescription ? detectSkills(normalizedJD) : [];
  const missingSkills = jdSkills.filter((skill) => !foundSkills.includes(skill));

  const score = calculateResumeScore(normalizedResume, foundSkills, missingSkills);
  const jobMatch = calculateJobMatch(foundSkills, jdSkills);
  const suggestions = generateSuggestions(
    normalizedResume,
    foundSkills,
    missingSkills,
    jobDescription
  );
  const insights = generateInsights(normalizedResume, foundSkills, jdSkills);

  return {
    score,
    foundSkills,
    missingSkills,
    suggestions,
    insights,
    jobMatch,
    jobDescriptionUsed: !!jobDescription,
    analyzedAt: new Date().toLocaleString()
  };
}

function normalizeText(text) {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

function detectSkills(text) {
  const found = [];

  SKILL_DATABASE.forEach((skill) => {
    if (text.includes(skill.toLowerCase())) {
      const formattedSkill = formatSkill(skill);
      if (!found.includes(formattedSkill)) {
        found.push(formattedSkill);
      }
    }
  });

  return found.sort();
}

function formatSkill(skill) {
  const map = {
    "javascript": "JavaScript",
    "typescript": "TypeScript",
    "html": "HTML",
    "css": "CSS",
    "python": "Python",
    "java": "Java",
    "react": "React",
    "node.js": "Node.js",
    "node": "Node.js",
    "express": "Express",
    "flask": "Flask",
    "django": "Django",
    "sql": "SQL",
    "mysql": "MySQL",
    "postgresql": "PostgreSQL",
    "mongodb": "MongoDB",
    "firebase": "Firebase",
    "git": "Git",
    "github": "GitHub",
    "rest api": "REST API",
    "api": "API",
    "bootstrap": "Bootstrap",
    "tailwind": "Tailwind",
    "aws": "AWS",
    "azure": "Azure",
    "docker": "Docker",
    "kubernetes": "Kubernetes",
    "linux": "Linux",
    "c++": "C++",
    "c#": "C#",
    "r": "R",
    "machine learning": "Machine Learning",
    "data analysis": "Data Analysis",
    "figma": "Figma",
    "ui/ux": "UI/UX",
    "problem solving": "Problem Solving",
    "communication": "Communication",
    "teamwork": "Teamwork"
  };

  return map[skill.toLowerCase()] || skill;
}

function calculateResumeScore(resumeText, foundSkills, missingSkills) {
  let score = 0;

  const sectionKeywords = ["experience", "education", "projects", "skills", "summary"];
  const matchedSections = sectionKeywords.filter((word) => resumeText.includes(word)).length;

  score += Math.min(foundSkills.length * 6, 48);
  score += matchedSections * 6;

  if (resumeText.length > 800) score += 10;
  if (resumeText.length > 1400) score += 6;

  if (resumeText.includes("github")) score += 6;
  if (resumeText.includes("linkedin")) score += 4;
  if (resumeText.includes("project")) score += 6;

  score -= Math.min(missingSkills.length * 4, 20);

  score = Math.max(20, Math.min(score, 100));
  return score;
}

function calculateJobMatch(foundSkills, jdSkills) {
  if (!jdSkills.length) return 0;

  const overlap = jdSkills.filter((skill) => foundSkills.includes(skill)).length;
  return Math.round((overlap / jdSkills.length) * 100);
}

function generateSuggestions(resumeText, foundSkills, missingSkills, jobDescription) {
  const suggestions = [];

  if (!resumeText.includes("projects")) {
    suggestions.push("Add a dedicated Projects section to highlight practical work and portfolio experience.");
  }

  if (!resumeText.includes("github")) {
    suggestions.push("Include your GitHub profile or repository links to strengthen recruiter trust.");
  }

  if (!resumeText.includes("linkedin")) {
    suggestions.push("Add your LinkedIn profile to make your resume look more complete and professional.");
  }

  if (foundSkills.length < 5) {
    suggestions.push("Your resume shows limited technical keywords. Add more relevant tools, frameworks, and languages you actually know.");
  }

  if (missingSkills.length > 0) {
    suggestions.push(`Consider improving or learning these missing role-related skills: ${missingSkills.join(", ")}.`);
  }

  if (jobDescription && missingSkills.length === 0) {
    suggestions.push("Great alignment with the job description. Tailor your achievements and project bullets even more closely to the role.");
  }

  if (!resumeText.includes("experience")) {
    suggestions.push("Add an Experience section even if you only have internships, part-time work, volunteering, or university projects.");
  }

  if (!resumeText.includes("summary")) {
    suggestions.push("Include a short professional summary at the top to quickly tell recruiters who you are and what role you want.");
  }

  return suggestions.length
    ? suggestions
    : ["Your resume looks strong. Next step: improve impact by adding measurable achievements and clearer project outcomes."];
}

function generateInsights(resumeText, foundSkills, jdSkills) {
  const insights = [];

  insights.push(`Detected ${foundSkills.length} core skill(s) from your resume.`);
  insights.push(`Resume text length looks ${resumeText.length > 1000 ? "healthy" : "slightly short"} for automated analysis.`);

  if (jdSkills.length) {
    insights.push(`The job description contains ${jdSkills.length} detected skill keyword(s).`);
  } else {
    insights.push("No job description was added, so match analysis is limited.");
  }

  if (foundSkills.includes("GitHub")) {
    insights.push("Good sign: your resume references GitHub, which helps technical recruiter screening.");
  }

  if (!foundSkills.includes("SQL") && !foundSkills.includes("MongoDB")) {
    insights.push("Consider adding database experience if you have it, since data-related keywords often help technical roles.");
  }

  if (foundSkills.length >= 8) {
    insights.push("Your resume contains a solid spread of technical keywords for a student portfolio profile.");
  }

  return insights;
}

function renderResults(result) {
  emptyState.classList.add("hidden");
  resultsWrapper.classList.remove("hidden");
  resultsWrapper.classList.add("results-animate");

  scoreValue.textContent = `${result.score}/100`;
  matchValue.textContent = `${result.jobMatch}%`;

  scoreMessage.textContent = getScoreMessage(result.score);
  matchMessage.textContent = result.jobDescriptionUsed
    ? getMatchMessage(result.jobMatch)
    : "No job description added for comparison.";

  foundSkillsContainer.innerHTML = "";
  missingSkillsContainer.innerHTML = "";
  suggestionsList.innerHTML = "";
  insightsBox.innerHTML = "";

  if (result.foundSkills.length) {
    result.foundSkills.forEach((skill) => {
      foundSkillsContainer.appendChild(createTag(skill, "tag-found"));
    });
  } else {
    foundSkillsContainer.innerHTML = `<span class="neutral-note">No recognizable skills detected.</span>`;
  }

  if (result.missingSkills.length) {
    result.missingSkills.forEach((skill) => {
      missingSkillsContainer.appendChild(createTag(skill, "tag-missing"));
    });
  } else {
    missingSkillsContainer.innerHTML = `<span class="neutral-note">No missing skills detected from the job description.</span>`;
  }

  result.suggestions.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    suggestionsList.appendChild(li);
  });

  result.insights.forEach((item) => {
    const div = document.createElement("div");
    div.className = "insight-item";
    div.textContent = item;
    insightsBox.appendChild(div);
  });

  const analyzedTime = document.createElement("div");
  analyzedTime.className = "insight-item";
  analyzedTime.innerHTML = `<strong>Analyzed:</strong> ${result.analyzedAt}`;
  insightsBox.appendChild(analyzedTime);

  requestAnimationFrame(() => {
    scoreBar.style.width = `${result.score}%`;
    matchBar.style.width = `${result.jobMatch}%`;

    scoreBar.style.background = getScoreGradient(result.score);
    matchBar.style.background = getMatchGradient(result.jobMatch);
  });
}

function createTag(text, className) {
  const span = document.createElement("span");
  span.className = className;
  span.textContent = text;
  return span;
}

function getScoreMessage(score) {
  if (score >= 85) return "Excellent resume strength for a student-level technical profile.";
  if (score >= 70) return "Strong resume. A few improvements can make it even better.";
  if (score >= 55) return "Decent start, but your resume needs stronger technical and structure signals.";
  return "Your resume needs improvement in structure, keywords, and role alignment.";
}

function getMatchMessage(match) {
  if (match >= 85) return "Very strong alignment with the target role.";
  if (match >= 65) return "Good match. Tailor a few missing areas.";
  if (match >= 40) return "Moderate match. Add stronger role-specific keywords.";
  return "Low match. Your resume should be tailored much more closely to this job.";
}

function getScoreGradient(score) {
  if (score >= 85) return "linear-gradient(90deg, #22c55e, #06b6d4)";
  if (score >= 70) return "linear-gradient(90deg, #84cc16, #22c55e)";
  if (score >= 55) return "linear-gradient(90deg, #f59e0b, #f97316)";
  return "linear-gradient(90deg, #ef4444, #f97316)";
}

function getMatchGradient(match) {
  if (match >= 85) return "linear-gradient(90deg, #22c55e, #14b8a6)";
  if (match >= 65) return "linear-gradient(90deg, #06b6d4, #22c55e)";
  if (match >= 40) return "linear-gradient(90deg, #f59e0b, #eab308)";
  return "linear-gradient(90deg, #ef4444, #f97316)";
}

function resetBars() {
  scoreBar.style.width = "0%";
  matchBar.style.width = "0%";
}

function showLoading(show) {
  if (show) {
    loadingCard.classList.remove("hidden");
  } else {
    loadingCard.classList.add("hidden");
  }
}

function saveResultsToLocalStorage(result) {
  localStorage.setItem("resumeAnalyzerResults", JSON.stringify(result));
}

function loadSavedResults() {
  const saved = localStorage.getItem("resumeAnalyzerResults");
  if (!saved) return;

  try {
    const parsed = JSON.parse(saved);
    renderResults(parsed);
  } catch (error) {
    console.error("Failed to load saved results:", error);
  }
}

loadSavedResults();