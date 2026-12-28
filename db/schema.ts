import { sqliteTable, text, integer, primaryKey, index } from "drizzle-orm/sqlite-core";
export const cards = sqliteTable("cards", {
  userId:text("user_id").notNull(), cardId:text("card_id").notNull(), concept:text("concept").notNull(), schedule:text("schedule").notNull(), updatedAt:integer("updated_at").notNull()
},t=>[primaryKey({columns:[t.userId,t.cardId]})]);
export const reviews = sqliteTable("reviews", {id:text("id").primaryKey(),userId:text("user_id").notNull(),cardId:text("card_id").notNull(),rating:text("rating").notNull(),reviewedAt:integer("reviewed_at").notNull()},t=>[index("reviews_user_date").on(t.userId,t.reviewedAt)]);
