package com.example.msp_bi.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.msp_bi.model.Tarefa;
import com.example.msp_bi.repository.TarefaRepository;
import com.example.msp_bi.repository.UsuarioRepository;

@RestController
@RequestMapping("/tarefas")
public class TarefaController {

    public record DetalhesTarefa(
            Long id,
            List<String> tecnicos,
            String quadro,
            String organizacao,
            String fonte) {
    }

    private final TarefaRepository repository;
    private final UsuarioRepository usuarioRepository;

    public TarefaController(
            TarefaRepository repository,
            UsuarioRepository usuarioRepository) {

        this.repository = repository;
        this.usuarioRepository = usuarioRepository;
    }

    @GetMapping
    public List<Tarefa> listar() {
        return repository.findAll();
    }

    @GetMapping("/relatorio-detalhes")
    @Transactional(readOnly = true)
    public List<DetalhesTarefa> listarDetalhesDoRelatorio() {
        return repository.findAll().stream()
                .map(tarefa -> {
                    var categoria = tarefa.getCategoriaTarefa();
                    var quadro = categoria == null ? null : categoria.getQuadroTarefa();
                    var fonte = quadro == null ? null : quadro.getFonteDados();
                    var organizacao = fonte == null ? null : fonte.getOrganizacao();

                    return new DetalhesTarefa(
                            tarefa.getId(),
                            tarefa.getTecnicos() == null
                                    ? List.of()
                                    : tarefa.getTecnicos().stream()
                                            .map(tecnico -> tecnico.getNome())
                                            .toList(),
                            quadro == null ? null : quadro.getNome(),
                            organizacao == null ? null : organizacao.getNome(),
                            fonte == null ? null : fonte.getPlataforma());
                })
                .toList();
    }

    @PostMapping
    public ResponseEntity<Tarefa> cadastrar(
            @RequestBody Tarefa tarefa) {

        tarefa.setId(null);

        Tarefa salvo = repository.save(tarefa);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(salvo);
    }

    @PutMapping("/{tarefaId}/usuario/{usuarioId}")
    public ResponseEntity<Tarefa> adicionarUsuario(
            @PathVariable Long tarefaId,
            @PathVariable Long usuarioId) {

        var tarefa = repository.findById(tarefaId);
        var usuario = usuarioRepository.findById(usuarioId);

        if (tarefa.isEmpty() || usuario.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        tarefa.get().getTecnicos().add(usuario.get());

        Tarefa atualizado = repository.save(tarefa.get());

        return ResponseEntity.ok(atualizado);
    }
}