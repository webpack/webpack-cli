<script<% if (langType === 'Typescript') { %> lang="ts"<% } %>>
<% if (langType === 'Typescript') { %>
interface Props {
  msg: string;
}

const { msg }: Props = $props();
<% } else { %>
const { msg } = $props();
<% } %>
</script>

<div class="container">
  <h1 class="heading">
    {msg}
  </h1>
  <p>
    This is a Webpack + Svelte project.
  </p>
</div>
