package com.example.msp_bi.controller;

import java.util.List;
import java.util.Objects;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.example.msp_bi.model.Chamado;
import com.example.msp_bi.model.ChamadoTecnico;
import com.example.msp_bi.repository.ChamadoRepository;

@RestController
@RequestMapping("/chamados")
public class ChamadoController {

    public record TecnicosChamado(Long id, List<String> tecnicos) {
    }

    private final ChamadoRepository repository;

    public ChamadoController(ChamadoRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Chamado> listar() {
        return repository.findAll();
    }

    @GetMapping("/relatorio-tecnicos")
    @Transactional(readOnly = true)
    public List<TecnicosChamado> listarTecnicosDoRelatorio() {
        return repository.findAll().stream()
                .map(chamado -> new TecnicosChamado(
                        chamado.getId(),
                        chamado.getTecnicos() == null
                                ? List.of()
                                : chamado.getTecnicos().stream()
                                        .map(ChamadoTecnico::getTecnico)
                                        .filter(Objects::nonNull)
                                        .map(tecnico -> tecnico.getNome())
                                        .toList()))
                .toList();
    }

}