import type { IconType } from 'react-icons';
import {
  SiPython,
  SiOpenjdk,
  SiMysql,
  SiScikitlearn,
  SiPytorch,
  SiTensorflow,
  SiOpencv,
  SiLangchain,
  SiPlotly,
  SiFastapi,
  SiFlask,
  SiDjango,
  SiStreamlit,
  SiReact,
  SiGit,
  SiDocker,
  SiMlflow,
} from 'react-icons/si';

import {
  TbBrain,
  TbEye,
  TbNetwork,
  TbLayersIntersect,
  TbChartHistogram,
  TbDatabase,
  TbSparkles,
  TbAdjustmentsHorizontal,
  TbApi,
  TbCpu,
  TbRobot,
  TbFileSpreadsheet,
  TbMathSymbols,
  TbBrandAws,
  TbBrandAzure,
  TbReportAnalytics,
  TbTable,
  TbServer,
} from 'react-icons/tb';

/** Default fallback icon if a skill is not found in the mapping. */
export const DEFAULT_SKILL_ICON: IconType = TbCpu;

/** Map skill names (exact string match from portfolio-data.ts) to react-icons. */
export const SKILL_ICON_MAP: Record<string, IconType> = {
  // Languages
  Python: SiPython,
  Java: SiOpenjdk,
  SQL: SiMysql,

  // Machine Learning
  'Supervised & Unsupervised Learning': TbBrain,
  'Ensemble Models': TbLayersIntersect,
  'Scikit-learn': SiScikitlearn,

  // Deep Learning & CV
  PyTorch: SiPytorch,
  TensorFlow: SiTensorflow,
  CNN: TbNetwork,
  Transformers: TbSparkles,
  RNN: TbNetwork,
  OpenCV: SiOpencv,
  YOLO: TbEye,
  'U-Net': TbLayersIntersect,

  // Generative AI & LLM
  'Transformer Architectures': TbSparkles,
  'Fine-tuning': TbAdjustmentsHorizontal,
  RAG: TbDatabase,
  LangChain: SiLangchain,
  LangGraph: TbNetwork,
  'AI Agents': TbRobot,

  // Data Visualization
  'Power BI': TbReportAnalytics,
  Tableau: TbChartHistogram,
  Excel: TbFileSpreadsheet,
  VBA: TbMathSymbols,
  Matplotlib: TbChartHistogram,
  Seaborn: TbChartHistogram,
  Plotly: SiPlotly,

  // Databases
  MySQL: SiMysql,
  'Oracle DB': TbServer,
  'SQL Server': TbTable,
  ChromaDB: TbDatabase,
  Pinecone: TbDatabase,

  // Frameworks & APIs
  FastAPI: SiFastapi,
  Flask: SiFlask,
  Django: SiDjango,
  Streamlit: SiStreamlit,
  React: SiReact,
  'RESTful APIs': TbApi,

  // Tools & DevOps
  Git: SiGit,
  Docker: SiDocker,
  MLFlow: SiMlflow,
  AWS: TbBrandAws,
  Azure: TbBrandAzure,
};

export function getSkillIcon(skillName: string): IconType {
  return SKILL_ICON_MAP[skillName] || DEFAULT_SKILL_ICON;
}
