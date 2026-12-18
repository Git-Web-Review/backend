import { Body, Delete, Get, Post } from "@nestjs/common";
import { User } from "@prisma/client";
import { ApiAuthenticatedController } from "../auth/api-controller.decorators";
import { CurrentUser } from "../auth/current-user.decorator";
import { DeletionResponseDto } from "../common/dto/deletion-response.dto";
import { ApiEndpoint, ApiTag, UuidParam } from "../common/swagger";
import { ThrottleGit } from "../common/throttling/throttling.module";
import { CreateSnapshotDto } from "./dto/create-snapshot.dto";
import {
  SnapshotResponseDto,
  SnapshotSummaryResponseDto,
} from "./dto/snapshot-response.dto";
import { SnapshotsService } from "./snapshots.service";

const SNAPSHOT_ID = "Snapshot identifier";

@ApiAuthenticatedController(ApiTag.Snapshots, "v1/snapshots")
export class SnapshotsController {
  constructor(private readonly snapshots: SnapshotsService) {}

  @Post()
  @ThrottleGit()
  @ApiEndpoint({
    summary: "Save a commit, a patch or a git-web link to share it",
    description:
      "Either `gitwebUrl` (its commit, or the 30 most recent commits of its branch, are read now) or pasted `content`. Deleted after a week without visits.",
    response: "Snapshot created",
    type: SnapshotSummaryResponseDto,
    created: true,
    validation: true,
  })
  create(
    @CurrentUser() user: User,
    @Body() dto: CreateSnapshotDto,
  ): Promise<SnapshotSummaryResponseDto> {
    return this.snapshots.create(user, dto);
  }

  @Get()
  @ApiEndpoint({
    summary: "List the caller's snapshots",
    description: "The 50 most recent, newest first, without their content.",
    response: "Snapshots returned",
    type: [SnapshotSummaryResponseDto],
  })
  listOwn(@CurrentUser() user: User): Promise<SnapshotSummaryResponseDto[]> {
    return this.snapshots.listOwn(user);
  }

  @Get(":id")
  @ApiEndpoint({
    summary: "Get one snapshot",
    description:
      "Any signed-in user with the link reads it. Reading it pushes its expiry back to a week from now.",
    response: "Snapshot returned",
    type: SnapshotResponseDto,
    notFound: true,
  })
  getOne(@UuidParam("id", SNAPSHOT_ID) id: string): Promise<SnapshotResponseDto> {
    return this.snapshots.getOne(id);
  }

  @Delete(":id")
  @ApiEndpoint({
    summary: "Delete a snapshot",
    description: "Only its author, or an admin.",
    response: "Snapshot deleted",
    type: DeletionResponseDto,
    notFound: true,
  })
  delete(
    @CurrentUser() user: User,
    @UuidParam("id", SNAPSHOT_ID) id: string,
  ): Promise<DeletionResponseDto> {
    return this.snapshots.delete(user, id);
  }
}
