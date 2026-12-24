<template>
  <main>
    <div id="app">
      <img alt="Webpack logo" :src="webpackLogo" />
      <h1 class="heading">
        This is the <span>About</span> page!
      </h1>
      <p>
        This is a webpack + {{ msg }} project.
      </p>
    </div>
  </main>
</template>

<script<% if (langType === 'Typescript') { %> lang="ts"<% } %> setup>
import webpackLogo from '../assets/webpack.png';

<% if (langType === 'Typescript') { %>

interface Props {
  msg: string
}

defineProps<Props>()
<% } else { %>

defineProps({
  msg: {
    type: String,
    required: true
  }
})
<% } %>
</script>
