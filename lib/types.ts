export type UserRole = "admin" | "general" | "guest";

export type User = {
  id: string;
  username: string;
  password: string;
  role: UserRole;
  created_at: string;
};

export type Notice = {
  id: string;
  title: string;
  body: string;
  category: string;
  author_id: string | null;
  author_name: string;
  created_at: string;
};

export type Schedule = {
  id: string;
  date: string;
  start_time: string | null;
  end_time: string | null;
  title: string;
  created_by: string | null;
  created_at: string;
};

export type NormaBook = {
  id: string;
  slug: string;
  title: string;
  total_problems: number;
  sort_order: number;
};

export type NormaRecord = { laps?: number; is_weak?: boolean;
  id: string;
  user_id: string;
  book_id: string;
  problem_number: number;
  completed_at: string;
};

export type EastTest = {
  id: string;
  title: string;
  duration_minutes: number;
  pdf_path: string;
  pdf_name: string;
  created_by: string | null;
  published_at: string;
};

export type EastSubmission = {
  id: string;
  test_id: string;
  user_id: string;
  file_path: string;
  file_name: string;
  file_type: "pdf" | "image";
  submitted_at: string;
};

export type Grade = {
  id: string;
  user_id: string;
  test_title: string;
  exam_date: string;
  score: number;
  max_score: number;
  answer_pdf_path: string;
  answer_pdf_name: string;
  model_pdf_path: string;
  model_pdf_name: string;
  created_at: string;
};

export type LearningContent = {
  id: string;
  title: string;
  kind: "youtube" | "pdf";
  youtube_url: string;
  pdf_path: string;
  pdf_name: string;
  created_by: string | null;
  created_at: string;
};

export type LibraryFolder = { cover_image_path?: string;
  id: string;
  name: string;
  created_by: string | null;
  created_at: string;
};

export type LibraryFile = {
  id: string;
  folder_id: string;
  file_name: string;
  file_path: string;
  uploaded_by: string | null;
  uploader_name: string;
  created_at: string;
};

export type RankingEntry = {
  userId: string;
  username: string;
  role: UserRole;
  total: number;
  rank: number;
  title: "部長" | "副部長" | null;
  belowQuota: boolean;
};
