import { Body, Delete, Get, Post } from "@nestjs/common";
import { User } from "@prisma/client";
import { ApiAuthenticatedController } from "../auth/api-controller.decorators";
import { CurrentUser } from "../auth/current-user.decorator";
import { DeletionResponseDto } from "../common/dto/deletion-response.dto";
import { ApiEndpoint, ApiTag, UuidParam } from "../common/swagger";
import { ThrottleGit } from "../common/throttling/throttling.module";
import { CreateSnippetDto } from "./dto/create-snippet.dto";
import {
  SnippetResponseDto,
  SnippetSummaryResponseDto,
} from "./dto/snippet-response.dto";
import { SnippetsService } from "./snippets.service";

const SNIPPET_ID = "Snippet identifier";

@ApiAuthenticatedController(ApiTag.Snippets, "v1/snippets")
export class SnippetsController {
  constructor(private readonly snippets: SnippetsService) {}

  @Post()
  @ThrottleGit()
  @ApiEndpoint({
    summary: "Save a commit, a patch or a git-web link to share it",
    description:
      "Either `gitwebUrl` (its commit, or the 30 most recent commits of its branch, are read now) or pasted `content`. Deleted after a week without visits.",
    response: "Snippet created",
    type: SnippetSummaryResponseDto,
    created: true,
    validation: true,
  })
  create(
    @CurrentUser() user: User,
    @Body() dto: CreateSnippetDto,
  ): Promise<SnippetSummaryResponseDto> {
    return this.snippets.create(user, dto);
  }

  @Get()
  @ApiEndpoint({
    summary: "List the caller's snippets",
    description: "The 50 most recent, newest first, without their content.",
    response: "Snippets returned",
    type: [SnippetSummaryResponseDto],
  })
  listOwn(@CurrentUser() user: User): Promise<SnippetSummaryResponseDto[]> {
    return this.snippets.listOwn(user);
  }

  @Get(":id")
  @ApiEndpoint({
    summary: "Get one snippet",
    description:
      "Any signed-in user with the link reads it. Reading it pushes its expiry back to a week from now.",
    response: "Snippet returned",
    type: SnippetResponseDto,
    notFound: true,
  })
  getOne(
    @CurrentUser() user: User,
    @UuidParam("id", SNIPPET_ID) id: string,
  ): Promise<SnippetResponseDto> {
    return this.snippets.getOne(user, id);
  }

  @Delete(":id")
  @ApiEndpoint({
    summary: "Delete a snippet",
    description: "Only its author, or an admin.",
    response: "Snippet deleted",
    type: DeletionResponseDto,
    notFound: true,
  })
  delete(
    @CurrentUser() user: User,
    @UuidParam("id", SNIPPET_ID) id: string,
  ): Promise<DeletionResponseDto> {
    return this.snippets.delete(user, id);
  }
}
