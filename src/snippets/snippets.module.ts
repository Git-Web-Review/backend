import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { ReviewsModule } from "../reviews/reviews.module";
import { SnippetCommentsController } from "./snippet-comments.controller";
import { SnippetCommentsService } from "./snippet-comments.service";
import { SnippetNotificationsService } from "./snippet-notifications.service";
import { SnippetsController } from "./snippets.controller";
import { SnippetsService } from "./snippets.service";

@Module({
  imports: [AuthModule, ReviewsModule, NotificationsModule],
  controllers: [SnippetsController, SnippetCommentsController],
  providers: [
    SnippetsService,
    SnippetCommentsService,
    SnippetNotificationsService,
  ],
  exports: [SnippetsService],
})
export class SnippetsModule {}
