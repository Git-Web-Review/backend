import { Body, Delete, Get, Patch, Post } from "@nestjs/common";
import { User, UserRole } from "@prisma/client";
import {
  ApiAdminOnly,
  ApiAuthenticatedController,
} from "../auth/api-controller.decorators";
import { CurrentUser } from "../auth/current-user.decorator";
import { DeletionResponseDto } from "../common/dto/deletion-response.dto";
import { ApiEndpoint, ApiTag, UuidParam } from "../common/swagger";
import { SnippetLinkRulesService } from "./snippet-link-rules.service";
import { SnippetLinkRuleResponseDto } from "./dto/snippet-link-rule-response.dto";
import { CreateSnippetLinkRuleDto } from "./dto/create-snippet-link-rule.dto";
import { UpdateSnippetLinkRuleDto } from "./dto/update-snippet-link-rule.dto";

/** Every signed-in user reads the rules; only admins change them. */
@ApiAuthenticatedController(ApiTag.SnippetLinkRules, "v1/snippet-link-rules")
export class SnippetLinkRulesController {
  constructor(private readonly rulesService: SnippetLinkRulesService) {}

  @Get()
  @ApiEndpoint({
    summary: "List snippet link rules",
    description:
      "Patterns that turn a snippet's repository into links to its files and lines. Admins additionally see the inactive ones.",
    response: "Snippet link rules returned",
    type: [SnippetLinkRuleResponseDto],
  })
  list(@CurrentUser() user: User): Promise<SnippetLinkRuleResponseDto[]> {
    return this.rulesService.list(user.role === UserRole.ADMIN);
  }

  @Post()
  @ApiAdminOnly()
  @ApiEndpoint({
    summary: "Create a snippet link rule",
    response: "Snippet link rule created",
    type: SnippetLinkRuleResponseDto,
    created: true,
    validation: true,
  })
  create(
    @Body() dto: CreateSnippetLinkRuleDto,
  ): Promise<SnippetLinkRuleResponseDto> {
    return this.rulesService.create(dto);
  }

  @Patch(":id")
  @ApiAdminOnly()
  @ApiEndpoint({
    summary: "Update a snippet link rule",
    response: "Snippet link rule updated",
    type: SnippetLinkRuleResponseDto,
    validation: true,
    notFound: true,
  })
  update(
    @UuidParam("id", "Snippet link rule identifier") id: string,
    @Body() dto: UpdateSnippetLinkRuleDto,
  ): Promise<SnippetLinkRuleResponseDto> {
    return this.rulesService.update(id, dto);
  }

  @Delete(":id")
  @ApiAdminOnly()
  @ApiEndpoint({
    summary: "Delete a snippet link rule",
    response: "Snippet link rule deleted",
    type: DeletionResponseDto,
    notFound: true,
  })
  delete(
    @UuidParam("id", "Snippet link rule identifier") id: string,
  ): Promise<DeletionResponseDto> {
    return this.rulesService.delete(id);
  }
}
