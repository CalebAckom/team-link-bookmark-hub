export type Bookmark = {
  id: string;
  owner_id: string;
  title: string;
  url: string;
  notes: string | null;
  tags: string[];
  created_at: string;
};

export type BookmarkInsert = Pick<Bookmark, "title" | "url" | "notes" | "tags">;
