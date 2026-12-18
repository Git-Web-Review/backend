import { Body, Delete, Get, Patch, Post, Put } from "@nestjs/common";
import { User } from "@prisma/client";
import { ApiAuthenticatedController } from "../auth/api-controller.decorators";
import { CurrentUser } from "../auth/current-user.decorator";
import { DeletionResponseDto } from "../common/dto/deletion-response.dto";
import { ApiEndpoint, ApiTag, UuidParam } from "../common/swagger";
import {
  CreateSnippetCommentDto,
  SetSnippetCommentDoneDto,
  SnippetCommentMessageDto,
  SnippetCommentResponseDto,
} from "./dto/snippet-comment.dto";
import { SnippetCommentsService } from "./snippet-comments.service";

const SNIPPET_ID = "Snippet identifier";
const COMMENT_ID = "Comment identifier";

@ApiAuthenticatedController(ApiTag.Snippets, "v1/snippets/:id/comments")
export class SnippetCommentsController {
  constructor(private readonly comments: SnippetCommentsService) {}

  @Get()
  @ApiEndpoint({
    summary: "List the comments of a snippet",
    description:
      "Every message, oldest first; `commentId` groups them in threads.",
    response: "Comments returned",
    type: [SnippetCommentResponseDto],
    notFound: true,
  })
  list(
    @UuidParam("id", SNIPPET_ID) id: string,
  ): Promise<SnippetCommentResponseDto[]> {
    return this.comments.list(id);
  }

  @Post()
  @ApiEndpoint({
    summary: "Open a thread on a line or a file of a snippet",
    response: "Comment created",
    type: SnippetCommentResponseDto,
    created: true,
    validation: true,
    notFound: true,
  })
  create(
    @CurrentUser() user: User,
    @UuidParam("id", SNIPPET_ID) id: string,
    @Body() dto: CreateSnippetCommentDto,
  ): Promise<SnippetCommentResponseDto> {
    return this.comments.create(user, id, dto);
  }

  @Post(":commentId/replies")
  @ApiEndpoint({
    summary: "Reply to a thread",
    response: "Reply created",
    type: SnippetCommentResponseDto,
    created: true,
    validation: true,
    notFound: true,
  })
  reply(
    @CurrentUser() user: User,
    @UuidParam("id", SNIPPET_ID) id: string,
    @UuidParam("commentId", COMMENT_ID) commentId: string,
    @Body() dto: SnippetCommentMessageDto,
  ): Promise<SnippetCommentResponseDto> {
    return this.comments.reply(user, id, commentId, dto.message);
  }

  @Patch(":commentId")
  @ApiEndpoint({
    summary: "Edit one's own message",
    response: "Comment updated",
    type: SnippetCommentResponseDto,
    validation: true,
    notFound: true,
  })
  update(
    @CurrentUser() user: User,
    @UuidParam("id", SNIPPET_ID) id: string,
    @UuidParam("commentId", COMMENT_ID) commentId: string,
    @Body() dto: SnippetCommentMessageDto,
  ): Promise<SnippetCommentResponseDto> {
    return this.comments.updateMessage(user, id, commentId, dto.message);
  }

  @Put(":commentId/done")
  @ApiEndpoint({
    summary: "Resolve or reopen a thread",
    description: "Any signed-in user, as anyone can comment.",
    response: "Thread updated",
    type: SnippetCommentResponseDto,
    validation: true,
    notFound: true,
  })
  setDone(
    @CurrentUser() user: User,
    @UuidParam("id", SNIPPET_ID) id: string,
    @UuidParam("commentId", COMMENT_ID) commentId: string,
    @Body() dto: SetSnippetCommentDoneDto,
  ): Promise<SnippetCommentResponseDto> {
    return this.comments.setDone(user, id, commentId, dto.done);
  }

  @Delete(":commentId")
  @ApiEndpoint({
    summary: "Delete a message",
    description:
      "Its author, or an admin. Deleting a thread's first message deletes the thread.",
    response: "Comment deleted",
    type: DeletionResponseDto,
    notFound: true,
  })
  delete(
    @CurrentUser() user: User,
    @UuidParam("id", SNIPPET_ID) id: string,
    @UuidParam("commentId", COMMENT_ID) commentId: string,
  ): Promise<DeletionResponseDto> {
    return this.comments.delete(user, id, commentId);
  }
}
