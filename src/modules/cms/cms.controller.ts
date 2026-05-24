import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { CmsService } from './cms.service';
import { CreateCmsUserDto } from './dto/cms-user.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe';
import { CmsRole } from '../../types';

@Controller('cms/users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(CmsRole.Administrator)
export class CmsController {
  constructor(private readonly cmsService: CmsService) {}

  @Post()
  createUser(@Body() dto: CreateCmsUserDto) {
    return this.cmsService.createUser(dto);
  }

  @Get()
  findAll() {
    return this.cmsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.cmsService.findOne(id);
  }

  @Patch(':id/deactivate')
  deactivate(@Param('id', ParseObjectIdPipe) id: string) {
    return this.cmsService.deactivate(id);
  }
}
