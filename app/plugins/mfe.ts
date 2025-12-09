import { mfeEventBus } from '~/utils/eventBus'

export default defineNuxtPlugin(() => {
  return {
    provide: {
      mfe: {
        mfeEventBus
      }
    }
  }
})
