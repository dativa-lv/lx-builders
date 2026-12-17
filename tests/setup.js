import { config, RouterLinkStub } from '@vue/test-utils';
import { vTooltip } from '@dativa-lv/lx-ui';

config.global.directives = {
  ...config.global.directives,
  tooltip: vTooltip,
};

config.global.stubs = {
  ...config.global.stubs,
  RouterLink: RouterLinkStub,
};
