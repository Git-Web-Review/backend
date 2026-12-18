import { Body, Delete, Get, Patch, Post, Put } from "@nestjs/common";
import { User } from "@prisma/client";
import { ApiAuthenticatedController } from "../auth/api-controller.decorators";
import { CurrentUser } from "../auth/current-user.decorator";
import { DeletionResponseDto } from "../common/dto/deletion-response.dto";
import { ApiEndpoint, ApiTag, UuidParam } from "../common/swagger";
import {
  CreateSnapshotCommentDto,
  SetSnapshotCommentDoneDto,
  SnapshotCommentMessageDto,
  SnapshotCommentResponseDto,
} from "./dto/snapshot-comment.dto";
import { SnapshotCommentsService } from "./snapshot-comments.service";

const SNAPSHOT_ID = "Snapshot identifier";
const COMMENT_ID = "Comment identifier";

@ApiAuthenticatedController(ApiTag.Snapshots, "v1/snapshots/:id/comments")
export class SnapshotCommentsController {
  constructor(private readonly comments: SnapshotCommentsService) {}

  @Get()
  @ApiEndpoint({
    summary: "List the comments of a snapshot",
    description: "Every message, oldest first; `commentId` groups them in threads.",
    response: "Comments returned",
    type: [SnapshotCommentResponseDto],
    notFound: true,
  })
  list(
    @UuidParam("id", SNAPSHOT_ID) id: string,
  ): Promise<SnapshotCommentResponseDto[]> {
    return this.comments.list(id);
  }

  @Post()
  @ApiEndpoint({
    summary: "Open a thread on a line or a file of a snapshot",
    response: "Comment created",
    type: SnapshotCommentResponseDto,
    created: true,
    validation: true,
    notFound: true,
  })
  create(
    @CurrentUser() user: User,
    @UuidParam("id", SNAPSHOT_ID) id: string,
    @Body() dto: CreateSnapshotCommentDto,
  ): Promise<SnapshotCommentResponseDto> {
    return this.comments.create(user, id, dto);
  }

  @Post(":commentId/replies")
  @ApiEndpoint({
    summary: "Reply to a thread",
    response: "Reply created",
    type: SnapshotCommentResponseDto,
    created: true,
    validation: true,
    notFound: true,
  })
  reply(
    @CurrentUser() user: User,
    @UuidParam("id", SNAPSHOT_ID) id: string,
    @UuidParam("commentId", COMMENT_ID) commentId: string,
    @Body() dto: SnapshotCommentMessageDto,
  ): Promise<SnapshotCommentResponseDto> {
    return this.comments.reply(user, id, commentId, dto.message);
  }

  @Patch(":commentId")
  @ApiEndpoint({
    summary: "Edit one's own message",
    response: "Comment updated",
    type: SnapshotCommentResponseDto,
    validation: true,
    notFound: true,
  })
  update(
    @CurrentUser() user: User,
    @UuidParam("id", SNAPSHOT_ID) id: string,
    @UuidParam("commentId", COMMENT_ID) commentId: string,
    @Body() dto: SnapshotCommentMessageDto,
  ): Promise<SnapshotCommentResponseDto> {
    return this.comments.updateMessage(user, id, commentId, dto.message);
  }

  @Put(":commentId/done")
  @ApiEndpoint({
    summary: "Resolve or reopen a thread",
    description: "Any signed-in user, as anyone can comment.",
    response: "Thread updated",
    type: SnapshotCommentResponseDto,
    validation: true,
    notFound: true,
  })
  setDone(
    @CurrentUser() user: User,
    @UuidParam("id", SNAPSHOT_ID) id: string,
    @UuidParam("commentId", COMMENT_ID) commentId: string,
    @Body() dto: SetSnapshotCommentDoneDto,
  ): Promise<SnapshotCommentResponseDto> {
    return this.comments.setDone(user, id, commentId, dto.done);
  }

  @Delete(":commentId")
  @ApiEndpoint({
    summary: "Delete a message",
    description: "Its author, or an admin. Deleting a thread's first message deletes the thread.",
    response: "Comment deleted",
    type: DeletionResponseDto,
    notFound: true,
  })
  delete(
    @CurrentUser() user: User,
    @UuidParam("id", SNAPSHOT_ID) id: string,
    @UuidParam("commentId", COMMENT_ID) commentId: string,
  ): Promise<DeletionResponseDto> {
    return this.comments.delete(user, id, commentId);
  }
}
